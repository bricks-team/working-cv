import { makeSignature } from "better-auth/crypto";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { getAuth } from "./auth";
import { createLegalAcceptanceHandler, hasLegalAcceptance } from "./legal-acceptance";
import { setupDocumentTest } from "./testing/document-test";

let fixture: Awaited<ReturnType<typeof setupDocumentTest>>;
let bindings: Parameters<typeof createLegalAcceptanceHandler>[0];
let cookie: string;

beforeEach(async () => {
  fixture = await setupDocumentTest(onTestFinished);
  bindings = {
    ...fixture.context.bindings,
    BETTER_AUTH_SECRET: "working-cv-test-secret-with-32-characters",
    BETTER_AUTH_URL: "https://api.working.cv",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    WEB_ORIGINS: "https://www.working.cv",
  };
  fixture.sqlite.exec(
    "INSERT INTO session(id,token,user_id,expires_at) VALUES('legal-session','legal-token','owner',4102444800)",
  );
  const context = await (await getAuth(bindings)).$context;
  cookie = `${context.authCookies.sessionToken.name}=${encodeURIComponent(`legal-token.${await makeSignature("legal-token", String(bindings.BETTER_AUTH_SECRET))}`)}`;
});

function createConfirmationRequest(body: unknown) {
  return new Request("https://api.working.cv/api/legal-acceptance", {
    body: JSON.stringify(body),
    headers: { cookie, "content-type": "application/json", origin: "https://www.working.cv" },
    method: "POST",
  });
}

describe("authenticated legal acceptance", () => {
  it("persists current versions for the session owner and preserves the first acceptance on retry", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-07T00:00:00Z"));
    const handler = createLegalAcceptanceHandler(bindings);
    const confirmation = {
      age14Confirmed: true,
      locale: "ko",
      privacyAcknowledged: true,
      termsAccepted: true,
      userId: "other",
    };
    expect(await hasLegalAcceptance(bindings, "owner")).toBe(false);
    expect((await handler(createConfirmationRequest(confirmation))).status).toBe(204);
    expect(await hasLegalAcceptance(bindings, "owner")).toBe(true);
    expect(await hasLegalAcceptance(bindings, "other")).toBe(false);
    vi.setSystemTime(new Date("2026-11-07T01:00:00Z"));
    expect((await handler(createConfirmationRequest(confirmation))).status).toBe(204);
    expect(fixture.sqlite.prepare("SELECT * FROM legal_acceptance").all()).toEqual([
      {
        id: expect.any(String),
        user_id: "owner",
        accepted_at: 1794009600,
        age_14_confirmed: 1,
        locale: "ko",
        privacy_version: "2026-09-26",
        terms_version: "2026-08-23",
      },
    ]);
  });

  it.each([
    null,
    [],
    {},
    { age14Confirmed: true, locale: "ko", termsAccepted: true },
    { age14Confirmed: false, locale: "ko", termsAccepted: true, privacyAcknowledged: true },
    { age14Confirmed: true, locale: "xx", termsAccepted: true, privacyAcknowledged: true },
  ])("rejects an incomplete or invalid confirmation: %j", async (body) => {
    expect(
      (await createLegalAcceptanceHandler(bindings)(createConfirmationRequest(body))).status,
    ).toBe(400);
    expect(await hasLegalAcceptance(bindings, "owner")).toBe(false);
  });

  it.each(["anonymous", "deleted", "untrusted"])("rejects %s consent", async (state) => {
    const request = createConfirmationRequest({
      age14Confirmed: true,
      locale: "en",
      termsAccepted: true,
      privacyAcknowledged: true,
    });
    if (state === "anonymous") request.headers.delete("cookie");
    if (state === "deleted")
      fixture.sqlite.exec("UPDATE user SET deletion_requested_at=1 WHERE id='owner'");
    if (state === "untrusted") request.headers.set("origin", "https://attacker.example");
    expect((await createLegalAcceptanceHandler(bindings)(request)).status).toBe(
      state === "untrusted" ? 403 : 401,
    );
    expect(await hasLegalAcceptance(bindings, "owner")).toBe(false);
  });

  it("requires new acceptance after a privacy-only version change without replacing history", async () => {
    fixture.sqlite.exec(
      "INSERT INTO legal_acceptance VALUES ('old','owner','2026-08-23','2026-01-01',1,'en',1)",
    );
    expect(await hasLegalAcceptance(bindings, "owner")).toBe(false);
    expect(
      (
        await createLegalAcceptanceHandler(bindings)(
          createConfirmationRequest({
            age14Confirmed: true,
            locale: "en",
            termsAccepted: true,
            privacyAcknowledged: true,
          }),
        )
      ).status,
    ).toBe(204);
    expect(await hasLegalAcceptance(bindings, "owner")).toBe(true);
    expect(
      fixture.sqlite.prepare("SELECT count(*) AS count FROM legal_acceptance").get()?.count,
    ).toBe(2);
  });
});
