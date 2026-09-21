import { describe, expect, it } from "vitest";
import { sourceDomain, viewDimensions } from "./cv-view-dimensions";

describe("view dimension minimization", () => {
  it("keeps only the registered domain and discards identifiers and URL secrets", () => {
    expect(
      sourceDomain("https://alice:secret@person.company.co.uk/private?token=secret#email", null),
    ).toBe("company.co.uk");
    expect(sourceDomain("https://alice.github.io/cv", null)).toBe("github.io");
    expect(sourceDomain("http://192.168.1.1/private", null)).toBe("other");
    expect(sourceDomain("http://localhost/private", null)).toBe("other");
    expect(sourceDomain("javascript:secret", null)).toBe("direct");
    expect(sourceDomain("https://www.working.cv", "https://www.working.cv")).toBe("internal");
    expect(sourceDomain(null, null)).toBe("direct");
  });
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0) Chrome/123.0 Safari/537.36 Edg/123.0", "desktop", "Edge"],
    ["Mozilla/5.0 (iPhone) AppleWebKit/605.1 Mobile Safari/604.1", "mobile", "Safari"],
    ["Mozilla/5.0 (iPad) FxiOS/123.0 Mobile Safari/604.1", "tablet", "Firefox"],
    ["Mozilla/5.0 (Linux; Android 14) Chrome/123.0 Safari/537.36", "tablet", "Chrome"],
    ["unknown", "other", "other"],
  ])("classifies %s without retaining its raw value", (ua, device, browser) => {
    expect(viewDimensions(ua, "", null)).toEqual({ source: "direct", device, browser });
  });
});
