import { describe, expect, it } from "vitest";
import { createDevAuthHandler } from "../dev-auth";

describe("development auth", () => {
  it("returns not found when the development login is disabled", async () => {
    const handler = createDevAuthHandler({
      BETTER_AUTH_SECRET: "working-cv-dev-secret-with-32-characters",
      BETTER_AUTH_URL: "http://localhost:8787",
      WEB_ORIGINS: "http://localhost:3000",
      DEV_AUTH_ENABLED: "false",
    });

    const response = await handler(
      new Request("http://server.test/api/dev/login", { method: "POST" }),
    );

    expect(response.status).toBe(404);
  });

  it("rejects non-POST requests even when enabled", async () => {
    const handler = createDevAuthHandler({
      BETTER_AUTH_SECRET: "working-cv-dev-secret-with-32-characters",
      BETTER_AUTH_URL: "http://localhost:8787",
      WEB_ORIGINS: "http://localhost:3000",
      DEV_AUTH_ENABLED: "true",
      DB: Object.create(null) as D1Database,
    });

    const response = await handler(new Request("http://server.test/api/dev/login"));

    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });
});
