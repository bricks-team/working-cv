import { describe, expect, it } from "vitest";
import { applyWebSecurityHeaders } from "./security-headers";

describe("web security headers", () => {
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
      new Response("ok"),
      "https://www.working.cv/s/aaaaaaaaaaaaaaaaaaaaaa",
    );
    const profile = applyWebSecurityHeaders(new Response("ok"), "https://www.working.cv/alex");
    const dashboard = applyWebSecurityHeaders(
      new Response("ok"),
      "https://www.working.cv/dashboard",
    );

    expect(shareLink.headers.get("cache-control")).toBe("no-store");
    expect(profile.headers.get("cache-control")).toBe("no-store");
    expect(dashboard.headers.get("cache-control")).toBe("no-store");
  });

  it("leaves shared public pages cacheable", () => {
    for (const path of [
      "/",
      "/explore",
      "/faq",
      "/legals/privacy",
      "/robots.txt",
      "/sitemap.xml",
    ]) {
      expect(
        applyWebSecurityHeaders(new Response("ok"), `https://www.working.cv${path}`).headers.get(
          "cache-control",
        ),
      ).toBeNull();
    }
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
