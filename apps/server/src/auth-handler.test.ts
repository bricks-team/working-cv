import { makeSignature } from "better-auth/crypto";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { graphql } from "graphql";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import application from "./index";
import { getAuth } from "./auth";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestKv } from "./testing/test-kv";
import { createTestR2 } from "./testing/test-r2";
import { createContext } from "./graphql/context";
import { schema } from "./graphql/schema";

const databases: Array<Awaited<ReturnType<typeof createDocumentTestContext>>> = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-26T00:00:00.000Z"));
});
afterEach(() => {
  for (const database of databases.splice(0)) database.sqlite.close();
  vi.useRealTimers();
});

async function setup(expiresAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60) {
  const database = await createDocumentTestContext();
  databases.push(database);
  const namespace = createTestKv();
  database.sqlite.exec("UPDATE user SET created_at=1,updated_at=1");
  const bindings = {
    ...database.context.bindings,
    OAUTH_KV: namespace,
    AVATARS: createTestR2(),
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: "https://api.example.com",
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  database.sqlite
    .prepare(
      "INSERT INTO session(id,token,user_id,expires_at,created_at,updated_at) VALUES('session','session-token','owner',?,1,1)",
    )
    .run(expiresAt);
  const auth = await getAuth(bindings);
  const context = await auth.$context;
  const signature = await makeSignature("session-token", bindings.BETTER_AUTH_SECRET);
  const cookie = `${context.authCookies.sessionToken.name}=${encodeURIComponent(`session-token.${signature}`)}`;
  const request = (path = "/api/auth/get-session") =>
    new Request(`https://api.example.com${path}`, {
      headers: { cookie },
    });
  const prepare = vi.spyOn(database.binding, "prepare");
  return { ...database, auth, bindings, namespace, prepare, request };
}

async function responseContract(response: Response, legalAccepted?: boolean) {
  const body = await response.json();
  const headers = new Headers(response.headers);
  if (body && legalAccepted !== undefined) headers.set("cache-control", "private, no-store");
  return {
    status: response.status,
    headers: [...headers],
    body: body && legalAccepted !== undefined ? { ...body, legalAccepted } : body,
  };
}

describe("runtime auth session requests", () => {
  it("reads an authenticated session once before checking its active owner", async () => {
    const fixture = await setup();
    const response = await application.fetch(fixture.request(), fixture.bindings);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ user: { id: "owner" }, legalAccepted: false });
    expect(
      fixture.prepare.mock.calls.filter(([query]) => /from "session"/i.test(query)),
    ).toHaveLength(1);
    expect(fixture.namespace.get).toHaveBeenCalledOnce();
  });

  it("reports acceptance from persisted current legal versions", async () => {
    const fixture = await setup();
    fixture.sqlite.exec(
      "INSERT INTO legal_acceptance VALUES ('accepted','owner','2026-08-23','2026-09-26',1,'en',1)",
    );
    const response = await application.fetch(fixture.request(), fixture.bindings);
    expect(await response.json()).toMatchObject({ legalAccepted: true });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each(["active", "refresh", "expired"] as const)(
    "preserves the Better Auth response and cookie headers for an %s session",
    async (state) => {
      const now = Math.floor(Date.now() / 1000);
      const expiresAt =
        now + (state === "expired" ? -1 : state === "refresh" ? 60 : 7 * 24 * 60 * 60);
      const expected = await setup(expiresAt);
      const actual = await setup(expiresAt);
      const baseline = await responseContract(
        await expected.auth.handler(expected.request()),
        false,
      );
      expect(
        await responseContract(await application.fetch(actual.request(), actual.bindings)),
      ).toEqual(baseline);
      if (state !== "active")
        expect(baseline.headers.some(([name]) => name === "set-cookie")).toBe(true);
    },
  );

  it.each(["marker", "ledger"] as const)(
    "blocks a session whose owner is deleted by %s",
    async (source) => {
      const fixture = await setup();
      if (source === "marker")
        fixture.sqlite.exec("UPDATE user SET deletion_requested_at=1 WHERE id='owner'");
      else fixture.namespace.get.mockResolvedValue(new Date().toISOString());
      const response = await application.fetch(fixture.request(), fixture.bindings);
      expect(response.status).toBe(403);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.text()).toBe("Account deletion is pending");
    },
  );

  it("preserves the SDK query flag that disables a session refresh", async () => {
    const expiresAt = Math.floor(Date.now() / 1000) + 60;
    const expected = await setup(expiresAt);
    const actual = await setup(expiresAt);
    const path = "/api/auth/get-session?disableRefresh=true";
    const baseline = await responseContract(
      await expected.auth.handler(expected.request(path)),
      false,
    );
    expect(
      await responseContract(await application.fetch(actual.request(path), actual.bindings)),
    ).toEqual(baseline);
    expect(actual.prepare.mock.calls.some(([query]) => /^update "session"/i.test(query))).toBe(
      false,
    );
  });

  it("does not authorize or query storage for an invalid session signature", async () => {
    const fixture = await setup();
    const request = fixture.request();
    request.headers.set(
      "cookie",
      `${(await fixture.auth.$context).authCookies.sessionToken.name}=invalid-token.invalid-signature`,
    );
    const response = await application.fetch(request, fixture.bindings);
    expect(response.status).toBe(200);
    expect(await response.json()).toBeNull();
    expect(fixture.prepare).not.toHaveBeenCalled();
    expect(fixture.namespace.get).not.toHaveBeenCalled();
  });

  it("keeps deletion checks on other authenticated Better Auth routes", async () => {
    const fixture = await setup();
    fixture.sqlite.exec("UPDATE user SET deletion_requested_at=1 WHERE id='owner'");
    expect(
      (await application.fetch(fixture.request("/api/auth/list-sessions"), fixture.bindings))
        .status,
    ).toBe(403);
  });

  it("keeps another authenticated route's precheck from consuming the refresh cookie", async () => {
    const expiresAt = Math.floor(Date.now() / 1000) + 60;
    const expected = await setup(expiresAt);
    const actual = await setup(expiresAt);
    const path = "/api/auth/ok";
    const baseline = await responseContract(await expected.auth.handler(expected.request(path)));
    expect(baseline.status).toBe(200);
    expect(
      await responseContract(await application.fetch(actual.request(path), actual.bindings)),
    ).toEqual(baseline);
    expect(
      actual.sqlite.prepare("SELECT expires_at FROM session WHERE id='session'").get()?.expires_at,
    ).toBe(expiresAt);
    expect(
      (await application.fetch(actual.request(), actual.bindings)).headers.has("set-cookie"),
    ).toBe(true);
  });

  it.each(["graphql", "view"] as const)(
    "keeps a %s authentication read from consuming a later refresh cookie",
    async (route) => {
      const expiresAt = Math.floor(Date.now() / 1000) + 60;
      const fixture = await setup(expiresAt);
      fixture.sqlite
        .prepare("INSERT INTO public_cv(user_id,payload,version) VALUES('owner',?,1)")
        .run(JSON.stringify(createEmptyCvDocument()));
      const headers = fixture.request().headers;
      headers.set("content-type", "application/json");
      headers.set("origin", "https://example.com");
      headers.set(
        "user-agent",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
      );
      if (route === "graphql") {
        expect(
          await graphql({
            schema,
            source: "{ viewer { id } }",
            contextValue: await createContext(fixture.bindings, headers),
          }),
        ).toMatchObject({
          data: { viewer: { id: expect.any(String) } },
        });
      } else {
        const response = await application.fetch(
          new Request("https://api.example.com/api/cv-views", {
            method: "POST",
            headers,
            body: JSON.stringify({ username: "owner" }),
          }),
          fixture.bindings,
        );
        expect(response.status).toBe(204);
        expect(response.headers.has("set-cookie")).toBe(false);
      }
      expect(
        fixture.sqlite.prepare("SELECT expires_at FROM session WHERE id='session'").get()
          ?.expires_at,
      ).toBe(expiresAt);
      const refresh = await application.fetch(fixture.request(), fixture.bindings);
      expect(refresh.headers.has("set-cookie")).toBe(true);
      expect(
        fixture.sqlite.prepare("SELECT expires_at FROM session WHERE id='session'").get()
          ?.expires_at,
      ).toBeGreaterThan(expiresAt);
    },
  );

  it.each(["expired", "revoked"] as const)(
    "rejects an %s session in GraphQL and the following session read",
    async (state) => {
      const fixture = await setup(Math.floor(Date.now() / 1000) + (state === "expired" ? -1 : 60));
      if (state === "revoked") fixture.sqlite.exec("DELETE FROM session");
      const headers = fixture.request().headers;
      headers.set("content-type", "application/json");
      const response = await graphql({
        schema,
        source: "{ viewer { id } }",
        contextValue: await createContext(fixture.bindings, headers),
      });
      expect(response).toEqual({ data: { viewer: null } });
      const session = await application.fetch(fixture.request(), fixture.bindings);
      expect(await session.json()).toBeNull();
      expect(session.headers.has("set-cookie")).toBe(true);
    },
  );

  it("does not query D1 or the deletion ledger for an anonymous session read", async () => {
    const fixture = await setup();
    const response = await application.fetch(
      new Request("https://api.example.com/api/auth/get-session"),
      fixture.bindings,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toBeNull();
    expect(fixture.prepare).not.toHaveBeenCalled();
    expect(fixture.namespace.get).not.toHaveBeenCalled();
  });
});
