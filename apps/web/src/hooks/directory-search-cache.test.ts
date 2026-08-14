import { describe, expect, it } from "vitest";
import { DirectorySearchCache, normalizeDirectorySearch } from "./directory-search-cache";

describe("directory search cache", () => {
  it("normalizes width, whitespace, and case consistently", () => {
    expect(normalizeDirectorySearch("  ＮＡＶＥＲ   Cloud ")).toBe("naver cloud");
  });

  it("separates localized results", () => {
    const cache = new DirectorySearchCache<string>();
    cache.set("ko", "naver", ["네이버"]);
    cache.set("en", "naver", ["Naver"]);

    expect(cache.get("ko", "naver")).toEqual(["네이버"]);
    expect(cache.get("en", "naver")).toEqual(["Naver"]);
  });

  it("evicts the least recently used result after fifty searches", () => {
    const cache = new DirectorySearchCache<number>();
    for (let index = 0; index < 50; index += 1) cache.set("ko", `query-${index}`, [index]);
    cache.get("ko", "query-0");
    cache.set("ko", "query-50", [50]);

    expect(cache.get("ko", "query-0")).toEqual([0]);
    expect(cache.get("ko", "query-1")).toBeUndefined();
  });
});
