import { describe, expect, it, vi } from "vitest";
import { checkRequestSecurity } from "./request-security";

function bindings() {
  return {
    BETTER_AUTH_URL: "https://api.working.cv",
    WEB_ORIGINS: "https://www.working.cv",
    API_RATE_LIMITER: { limit: vi.fn(async () => ({ success: true })) },
    TELEMETRY_RATE_LIMITER: { limit: vi.fn(async () => ({ success: true })) },
    AUTH_RATE_LIMITER: { limit: vi.fn(async () => ({ success: true })) },
  };
}
function request(path: string, headers = {}) {
  return new Request(`https://api.working.cv${path}`, {
    headers: { "cf-connecting-ip": "192.0.2.1", ...headers },
  });
}

describe("Worker request security", () => {
  it("rejects alternate Worker hosts before using application bindings", async () => {
    const env = bindings();
    const response = await checkRequestSecurity(
      new Request("https://worker.example.workers.dev/api/graphql", {
        headers: { "cf-connecting-ip": "192.0.2.1" },
      }),
      env,
    );
    expect(response?.status).toBe(404);
    expect(env.API_RATE_LIMITER.limit).not.toHaveBeenCalled();
  });
  it.each(["/api/graphql", "/mcp", "/oauth/token", "/api/cv-views", "/api/events"])(
    "limits %s before downstream work",
    async (path) => {
      const env = bindings();
      env.API_RATE_LIMITER.limit.mockResolvedValue({ success: false });
      const response = await checkRequestSecurity(request(path), env);
      expect(response?.status).toBe(429);
      expect(response?.headers.get("retry-after")).toBe("60");
    },
  );
  it("shares a key across routes and ignores spoofed forwarded headers", async () => {
    const env = bindings();
    await checkRequestSecurity(request("/api/graphql", { "x-forwarded-for": "fake" }), env);
    await checkRequestSecurity(request("/api/cv-views"), env);
    expect(env.API_RATE_LIMITER.limit.mock.calls).toEqual([
      [{ key: "192.0.2.1" }],
      [{ key: "192.0.2.1" }],
    ]);
    expect(env.TELEMETRY_RATE_LIMITER.limit).toHaveBeenCalledOnce();
  });
  it("fails closed when the limiter is missing or unavailable", async () => {
    expect((await checkRequestSecurity(request("/api/graphql"), {}))?.status).toBe(503);
    const env = bindings();
    env.API_RATE_LIMITER.limit.mockRejectedValue(new Error("unavailable"));
    expect((await checkRequestSecurity(request("/api/graphql"), env))?.status).toBe(503);
  });
  it("limits session reads as API traffic without consuming the credential-attempt bucket", async () => {
    const env = bindings();
    env.AUTH_RATE_LIMITER.limit.mockResolvedValue({ success: false });
    expect(await checkRequestSecurity(request("/api/auth/get-session"), env)).toBeNull();
    expect(env.API_RATE_LIMITER.limit).toHaveBeenCalledExactlyOnceWith({ key: "192.0.2.1" });
    expect(env.AUTH_RATE_LIMITER.limit).not.toHaveBeenCalled();
    env.API_RATE_LIMITER.limit.mockResolvedValue({ success: false });
    expect((await checkRequestSecurity(request("/api/auth/get-session"), env))?.status).toBe(429);
  });
  it.each([
    { path: "/api/auth/sign-in/email", method: "POST" },
    { path: "/oauth/authorize", method: "GET" },
    { path: "/api/auth/get-session", method: "POST" },
  ])("preserves the stricter authentication bucket for $method $path", async ({ path, method }) => {
    const env = bindings();
    env.AUTH_RATE_LIMITER.limit.mockResolvedValue({ success: false });
    const response = await checkRequestSecurity(new Request(request(path), { method }), env);
    expect(response?.status).toBe(429);
    expect(env.AUTH_RATE_LIMITER.limit).toHaveBeenCalledExactlyOnceWith({ key: "192.0.2.1" });
  });
  it.each(["/api/graphql", "/api/account", "/api/avatar", "/api/cv-images", "/api/events"])(
    "rejects an untrusted origin on %s before quota or database work",
    async (path) => {
      const env = bindings();
      expect(
        (await checkRequestSecurity(request(path, { origin: "https://evil.example" }), env))
          ?.status,
      ).toBe(403);
      expect(env.API_RATE_LIMITER.limit).not.toHaveBeenCalled();
    },
  );
  it("never exposes development login on a public host", async () => {
    expect(
      (
        await checkRequestSecurity(request("/api/dev/login"), {
          ...bindings(),
          DEV_AUTH_ENABLED: "true",
        })
      )?.status,
    ).toBe(404);
  });
});
