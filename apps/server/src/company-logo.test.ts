import { describe, expect, it, vi } from "vitest";
import { companyLogoObjectKey, createCompanyLogoHandler } from "./company-logo";

function createObject(contentType = "image/svg+xml") {
  return {
    body: "<svg/>",
    httpEtag: '"logo-etag"',
    writeHttpMetadata(headers: Headers) {
      headers.set("content-type", contentType);
    },
  };
}

describe("company logo handler", () => {
  it("serves an approved SVG from the company logo namespace", async () => {
    const bucket = { get: vi.fn().mockResolvedValue(createObject()) };
    const response = await createCompanyLogoHandler(bucket as never)(
      new Request("https://api.working.cv/company-logos/figma.svg?v=checksum"),
    );

    expect(bucket.get).toHaveBeenCalledWith("company-logos/figma.svg");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/svg+xml");
    expect(response.headers.get("cache-control")).toContain("immutable");
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("rejects malformed identifiers and non-SVG objects", async () => {
    const bucket = { get: vi.fn().mockResolvedValue(createObject("image/png")) };
    const handle = createCompanyLogoHandler(bucket as never);

    expect(
      (await handle(new Request("https://api.working.cv/company-logos/../avatar.svg"))).status,
    ).toBe(404);
    expect(
      (await handle(new Request("https://api.working.cv/company-logos/figma.svg"))).status,
    ).toBe(415);
  });

  it("rejects writes to public company logo routes", async () => {
    const handle = createCompanyLogoHandler({ get: vi.fn() } as never);
    const response = await handle(
      new Request("https://api.working.cv/company-logos/figma.svg", { method: "PUT" }),
    );

    expect(response.status).toBe(405);
  });

  it("builds stable object keys", () => {
    expect(companyLogoObjectKey("atlassian")).toBe("company-logos/atlassian.svg");
  });
});
