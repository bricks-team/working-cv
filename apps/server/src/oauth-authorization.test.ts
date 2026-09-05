import { describe, expect, it } from "vitest";
import { renderOAuthConsentPage } from "./oauth-consent-page";

describe("renderOAuthConsentPage", () => {
  it("renders the working.cv brand and requested MCP permissions", async () => {
    const response = renderOAuthConsentPage({
      clientName: "Universal MCP client",
      email: "alex@example.com",
      scopes: ["working-cv:read", "working-cv:write"],
    });
    const body = await response.text();

    expect(response.headers.get("content-security-policy")).toContain(
      "img-src https://www.working.cv",
    );
    expect(body).toContain('src="https://www.working.cv/favicon.svg"');
    expect(body).toContain("Connect Universal MCP client?");
    expect(body).toContain("Read your working.cv data");
    expect(body).toContain("Update your working.cv data");
    expect(body).toContain("alex@example.com");
  });

  it("only shows granted scopes and escapes account data", async () => {
    const response = renderOAuthConsentPage({
      clientName: '<script>alert("client")</script>',
      email: "alex&team@example.com",
      scopes: ["working-cv:read"],
    });
    const body = await response.text();

    expect(body).toContain("&lt;script&gt;alert(&quot;client&quot;)&lt;/script&gt;");
    expect(body).toContain("alex&amp;team@example.com");
    expect(body).toContain("Read your working.cv data");
    expect(body).not.toContain("Update your working.cv data");
    expect(body).not.toContain('<script>alert("client")</script>');
  });
});
