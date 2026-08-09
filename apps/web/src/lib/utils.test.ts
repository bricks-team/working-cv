import { describe, expect, it } from "vitest";
import { sanitizeUrl, withUniqueKey } from "~/lib/utils";

describe("sanitizeUrl", () => {
  it.each([
    ["https://example.com", "https://example.com"],
    ["http://example.com/path", "http://example.com/path"],
    ["/about", "/about"],
    ["page.html", "page.html"],
    ["  https://example.com  ", "https://example.com"],
  ])("allows safe URL %s", (url, expected) => {
    expect(sanitizeUrl(url)).toBe(expected);
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,<h1>hi</h1>",
    "vbscript:msgbox",
    "//evil.com",
  ])("rejects unsafe URL %s", (url) => {
    expect(sanitizeUrl(url)).toBe("");
  });
});

describe("withUniqueKey", () => {
  it("adds stable suffixes to duplicate values", () => {
    expect(withUniqueKey(["foo", "foo", "foo"])).toEqual([
      { key: "foo", value: "foo" },
      { key: "foo-2", value: "foo" },
      { key: "foo-3", value: "foo" },
    ]);
  });

  it("avoids collisions with values that already contain a suffix", () => {
    expect(withUniqueKey(["foo", "foo-2", "foo"]).map(({ key }) => key)).toEqual([
      "foo",
      "foo-2",
      "foo-3",
    ]);
  });
});
