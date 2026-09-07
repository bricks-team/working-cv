import { describe, expect, it } from "vitest";
import { applyWebSecurityHeaders } from "./security-headers";

describe("web security headers", () => {
  const htmlResponse = () =>
    new Response("<!doctype html>", { headers: { "content-type": "text/html; charset=utf-8" } });

  it("prevents framing, MIME sniffing, and accidental permission access", () => {
    const response = applyWebSecurityHeaders(new Response("ok"));

    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("content-security-policy")).toContain("'wasm-unsafe-eval'");
    expect(response.headers.get("content-security-policy")).toContain("worker-src 'self' blob:");
    expect(response.headers.get("content-security-policy")).toContain(
      "connect-src 'self' https://api.working.cv https://api.github.com",
    );
    expect(response.headers.get("content-security-policy")).not.toMatch(/(?:^| )'unsafe-eval'/);
    expect(response.headers.get("permissions-policy")).toBe(
      "camera=(), geolocation=(), microphone=()",
    );
    expect(response.headers.get("strict-transport-security")).toContain("includeSubDomains");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
  });

  it("keeps revocable and signed-in pages out of every cache", () => {
    const shareLink = applyWebSecurityHeaders(
      htmlResponse(),
      "https://www.working.cv/s/aaaaaaaaaaaaaaaaaaaaaa",
    );
    const profile = applyWebSecurityHeaders(htmlResponse(), "https://www.working.cv/alex");
    const dashboard = applyWebSecurityHeaders(htmlResponse(), "https://www.working.cv/dashboard");

    expect(shareLink.headers.get("cache-control")).toBe("no-store, no-transform");
    expect(profile.headers.get("cache-control")).toBe("no-store, no-transform");
    expect(dashboard.headers.get("cache-control")).toBe("no-store, no-transform");
  });

  it("prevents intermediaries from transforming shared public pages without disabling caching", () => {
    for (const path of ["/", "/explore", "/faq", "/legals/privacy"]) {
      expect(
        applyWebSecurityHeaders(htmlResponse(), `https://www.working.cv${path}`).headers.get(
          "cache-control",
        ),
      ).toBe("no-transform");
    }
  });

  it("does not disable transformations for non-HTML responses", () => {
    const response = applyWebSecurityHeaders(
      new Response("body {}", { headers: { "content-type": "text/css" } }),
      "https://www.working.cv/assets/app.css",
    );

    expect(response.headers.get("cache-control")).toBeNull();
  });

  it("allows the separate local API origin only for local development", () => {
    const local = applyWebSecurityHeaders(new Response("ok"), "http://localhost:3000");
    const production = applyWebSecurityHeaders(new Response("ok"), "https://www.working.cv");

    expect(local.headers.get("content-security-policy")).toContain("http://localhost:*");
    expect(local.headers.get("content-security-policy")).toContain(
      "img-src 'self' data: blob: https://api.working.cv http://localhost:*",
    );
    expect(production.headers.get("content-security-policy")).not.toContain("http://localhost:*");
  });
});
