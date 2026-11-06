import { afterEach, describe, expect, it, vi } from "vitest";
import { makeSignature } from "better-auth/crypto";
import { getActiveSession, getAuth, revokeUserSessions } from "./auth";
import { createDocumentTestContext } from "./testing/local-d1";

const databases: Array<Awaited<ReturnType<typeof createDocumentTestContext>>> = [];
afterEach(() => {
  for (const database of databases.splice(0)) database.sqlite.close();
});
async function setup() {
  const database = await createDocumentTestContext();
  databases.push(database);
  const bindings = {
    ...database.context.bindings,
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: "https://api.example.com",
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  return { ...database, bindings };
}
const cachedSession = () => ({
  id: "migrated-session",
  token: "unchanged-session-token",
  userId: "owner",
  expiresAt: new Date(Date.now() + 86400000).toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ipAddress: "",
  userAgent: "browser",
});
function stageSession(fixture: Awaited<ReturnType<typeof setup>>, cached = cachedSession()) {
  fixture.sqlite
    .prepare(
      "INSERT INTO session(id,token,user_id,expires_at,created_at,updated_at,ip_address,user_agent) VALUES(?,?,?,?,?,?,?,?)",
    )
    .run(
      cached.id,
      cached.token,
      cached.userId,
      Math.floor(Date.parse(cached.expiresAt) / 1000),
      Math.floor(Date.parse(cached.createdAt) / 1000),
      Math.floor(Date.parse(cached.updatedAt) / 1000),
      cached.ipAddress,
      cached.userAgent,
    );
  return cached;
}
async function cookie(fixture: Awaited<ReturnType<typeof setup>>, token: string) {
  const context = await (await getAuth(fixture.bindings)).$context;
  return new Headers({
    cookie: `${context.authCookies.sessionToken.name}=${encodeURIComponent(`${token}.${await makeSignature(token, fixture.bindings.BETTER_AUTH_SECRET)}`)}`,
  });
}

describe("D1-owned authentication sessions", () => {
  it("preserves the existing signed cookie after staging its cache payload and cloning the D1 records", async () => {
    const original = await setup();
    const cached = stageSession(original);
    const headers = await cookie(original, cached.token);
    expect((await getActiveSession(original.bindings, headers))?.user.id).toBe("owner");
    const cloned = await setup();
    stageSession(cloned, cached);
    expect((await getActiveSession(cloned.bindings, headers))?.session.token).toBe(cached.token);
    const context = await (await getAuth(cloned.bindings)).$context;
    expect(context.options).not.toHaveProperty("secondaryStorage");
    expect(context.options.verification).not.toHaveProperty("storeInDatabase");
  });
  it("deletes all sessions for an owner with one indexed D1 statement", async () => {
    const fixture = await setup();
    for (let index = 0; index < 600; index++)
      stageSession(fixture, {
        ...cachedSession(),
        id: `session-${index}`,
        token: `token-${index}`,
      });
    fixture.sqlite
      .prepare(
        "INSERT INTO session(id,token,user_id,expires_at) VALUES('other-session','other-token','other',4102444800)",
      )
      .run();
    const prepare = vi.spyOn(fixture.binding, "prepare");
    await revokeUserSessions(fixture.bindings, "owner");
    expect(prepare).toHaveBeenCalledOnce();
    expect(
      fixture.sqlite.prepare("SELECT count(*) AS count FROM session WHERE user_id='owner'").get()
        ?.count,
    ).toBe(0);
    expect(
      fixture.sqlite.prepare("SELECT count(*) AS count FROM session WHERE user_id='other'").get()
        ?.count,
    ).toBe(1);
  });
  it("blocks a preserved session as soon as deletion starts and cascades late inserted rows", async () => {
    const fixture = await setup();
    const cached = stageSession(fixture);
    const headers = await cookie(fixture, cached.token);
    fixture.sqlite.exec("UPDATE user SET deletion_requested_at=1 WHERE id='owner'");
    expect(await getActiveSession(fixture.bindings, headers)).toBeNull();
    stageSession(fixture, { ...cached, id: "late-session", token: "late-token" });
    fixture.sqlite.exec("DELETE FROM user WHERE id='owner'");
    expect(fixture.sqlite.prepare("SELECT count(*) AS count FROM session").get()?.count).toBe(0);
    expect(() =>
      stageSession(fixture, { ...cached, id: "after-delete", token: "after-delete" }),
    ).toThrow("FOREIGN KEY constraint failed");
  });
  it("creates a user and session before legal acceptance without a confirmation cookie", async () => {
    const fixture = await setup();
    const context = await (await getAuth(fixture.bindings)).$context;
    const created = await context.internalAdapter.createUser(
      {
        name: "New user",
        email: "new@example.com",
      },
      { method: "oauth", oauth: { providerId: "google", profile: { sub: "new" } } },
    );
    const session = await context.internalAdapter.createSession(created.id);
    expect(session?.userId).toBe(created.id);
    expect(
      fixture.sqlite.prepare("SELECT count(*) AS count FROM legal_acceptance").get()?.count,
    ).toBe(0);
    fixture.sqlite.prepare("UPDATE user SET deletion_requested_at=1 WHERE id=?").run(created.id);
    expect(await context.internalAdapter.createSession(created.id)).toBeNull();
  });

  it("persists an onboarding username when Better Auth includes an undefined image", async () => {
    const fixture = await setup();
    fixture.sqlite.exec(
      "UPDATE user SET username=NULL, image='https://provider.example/original' WHERE id='owner'",
    );
    const cached = stageSession(fixture);
    const headers = await cookie(fixture, cached.token);
    const auth = await getAuth(fixture.bindings);

    await expect(
      auth.api.updateUser({ headers, body: { username: "New_Owner" } }),
    ).resolves.toEqual({ status: true });

    expect(
      fixture.sqlite.prepare("SELECT username FROM user WHERE id='owner'").get()?.username,
    ).toBe("new_owner");
    expect((await getActiveSession(fixture.bindings, headers))?.user.username).toBe("new_owner");
    expect(fixture.sqlite.prepare("SELECT image FROM user WHERE id='owner'").get()?.image).toBe(
      "https://provider.example/original",
    );
    expect(
      fixture.sqlite.prepare("SELECT username FROM user WHERE id='other'").get()?.username,
    ).toBe("other");
  });
  it.each([null, "https://provider.example/replaced"])(
    "rejects an auth image update to %s before Better Auth can merge it into the stored user",
    async (image) => {
      const fixture = await setup();
      const cached = stageSession(fixture);
      const headers = await cookie(fixture, cached.token);
      fixture.sqlite.exec(
        "UPDATE user SET image='https://provider.example/original' WHERE id='owner'",
      );
      const auth = await getAuth(fixture.bindings);
      await expect(auth.api.updateUser({ headers, body: { image } })).resolves.toEqual({
        status: true,
      });
      expect(fixture.sqlite.prepare("SELECT image FROM user WHERE id='owner'").get()?.image).toBe(
        "https://provider.example/original",
      );
    },
  );
});
