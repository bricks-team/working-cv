import { describe, expect, it } from "vitest";
import { createLegalAcceptanceHandler, parseLegalAcceptance } from "./legal-acceptance";

const secret = "working-cv-test-secret-with-32-characters";
const bindings = {
  BETTER_AUTH_SECRET: secret,
  BETTER_AUTH_URL: "https://api.working.cv",
  CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
  CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  WEB_ORIGINS: "https://www.working.cv",
};

function createConfirmationRequest(body: Record<string, unknown>) {
  return new Request("https://api.working.cv/api/legal-acceptance", {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", origin: "https://www.working.cv" },
    method: "POST",
  });
}

describe("legal acceptance", () => {
  it("issues a short-lived signed confirmation and parses its strict contract", async () => {
    const response = await createLegalAcceptanceHandler(bindings)(
      createConfirmationRequest({
        age14Confirmed: true,
        locale: "ko",
        privacyAcknowledged: true,
        termsAccepted: true,
      }),
    );

    expect(response.status).toBe(204);
    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain("Max-Age=600");
    expect(setCookie).toContain("Domain=working.cv");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");

    const cookie = setCookie?.split(";", 1)[0];
    const acceptance = await parseLegalAcceptance(new Headers({ cookie: cookie ?? "" }), secret);
    expect(acceptance).toMatchObject({
      age14Confirmed: true,
      locale: "ko",
      privacyVersion: "2026-08-16",
      termsVersion: "2026-08-12",
    });
  });

  it("rejects incomplete confirmations and untrusted origins", async () => {
    const handler = createLegalAcceptanceHandler(bindings);
    const incomplete = await handler(createConfirmationRequest({ locale: "ko" }));
    const untrusted = await handler(
      new Request("https://api.working.cv/api/legal-acceptance", {
        headers: { origin: "https://attacker.example" },
        method: "POST",
      }),
    );

    expect(incomplete.status).toBe(400);
    expect(untrusted.status).toBe(403);
  });

  it("rejects a modified confirmation", async () => {
    const response = await createLegalAcceptanceHandler(bindings)(
      createConfirmationRequest({
        age14Confirmed: true,
        locale: "en",
        privacyAcknowledged: true,
        termsAccepted: true,
      }),
    );
    const cookie = response.headers.get("set-cookie")?.split(";", 1)[0] ?? "";
    const modified = cookie.replace(
      "working-cv-legal-acceptance=",
      "working-cv-legal-acceptance=x",
    );

    await expect(
      parseLegalAcceptance(new Headers({ cookie: modified }), secret),
    ).resolves.toBeNull();
  });
});
