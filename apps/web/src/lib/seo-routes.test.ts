import { describe, expect, it, vi } from "vitest";
import {
  handleSeoRoute,
  loadDiscoverableUsernames,
  renderRobotsTxt,
  renderSitemapXml,
} from "./seo-routes";

vi.mock("~/lib/browser-api/client", () => ({
  requestBrowser: vi.fn(() => {
    throw new Error("directory unavailable");
  }),
}));

describe("robots.txt", () => {
  it("keeps authenticated and API routes out of the index and points at the sitemap", () => {
    const robots = renderRobotsTxt("https://www.working.cv");

    expect(robots).toContain("Disallow: /dashboard");
    expect(robots).toContain("Disallow: /login");
    expect(robots).toContain("Disallow: /onboarding");
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain("Sitemap: https://www.working.cv/sitemap.xml");
  });
});

describe("sitemap.xml", () => {
  it("renders absolute URLs for every path", () => {
    const sitemap = renderSitemapXml(["/", "/explore", "/ada"], "https://www.working.cv");

    expect(sitemap).toContain("<loc>https://www.working.cv/</loc>");
    expect(sitemap).toContain("<loc>https://www.working.cv/explore</loc>");
    expect(sitemap).toContain("<loc>https://www.working.cv/ada</loc>");
  });

  it("escapes XML metacharacters so a username cannot break the document", () => {
    const sitemap = renderSitemapXml(["/a&b"], "https://www.working.cv");

    expect(sitemap).toContain("&amp;");
    expect(sitemap).not.toContain("/a&b<");
  });
});

describe("discoverable username collection", () => {
  it("follows the cursor until the directory reports no more pages", async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce({
        data: { discoverableCvs: { items: [{ username: "ada" }], nextCursor: "ada" } },
      })
      .mockResolvedValueOnce({
        data: { discoverableCvs: { items: [{ username: "grace" }], nextCursor: null } },
      });

    await expect(loadDiscoverableUsernames(fetchPage)).resolves.toEqual(["ada", "grace"]);
    expect(fetchPage).toHaveBeenCalledTimes(2);
    expect(fetchPage).toHaveBeenLastCalledWith("ada");
  });

  it("skips listings without a username", async () => {
    const fetchPage = vi.fn().mockResolvedValue({
      data: { discoverableCvs: { items: [{ username: null }, { username: "ada" }] } },
    });

    await expect(loadDiscoverableUsernames(fetchPage)).resolves.toEqual(["ada"]);
  });
});

describe("crawler route handling", () => {
  it("serves robots.txt as plain text", async () => {
    const response = await handleSeoRoute(new Request("https://www.working.cv/robots.txt"));

    expect(response?.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    await expect(response?.text()).resolves.toContain("User-agent: *");
  });

  it("still serves the static sitemap entries when the directory fails", async () => {
    const response = await handleSeoRoute(new Request("https://www.working.cv/sitemap.xml"));
    const body = await response?.text();

    expect(response?.headers.get("content-type")).toBe("application/xml; charset=utf-8");
    expect(body).toContain("<loc>https://www.working.cv/explore</loc>");
    expect(body).toContain("<loc>https://www.working.cv/support</loc>");
  });

  it("declines routes it does not own so the application router handles them", async () => {
    await expect(handleSeoRoute(new Request("https://www.working.cv/explore"))).resolves.toBeNull();
    await expect(
      handleSeoRoute(new Request("https://www.working.cv/robots.txt", { method: "POST" })),
    ).resolves.toBeNull();
  });
});
