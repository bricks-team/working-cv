import { describe, expect, it } from "vitest";
import { resolveBrowserLocale } from "./locale-strategy";

describe("resolveBrowserLocale", () => {
  it.each(["zh", "zh-CN", "zh-SG", "zh-Hans-CN"])("maps %s to simplified Chinese", (tag) => {
    expect(resolveBrowserLocale([tag])).toBe("zh-Hans");
  });

  it.each(["zh-TW", "zh-HK", "zh-MO", "zh-Hant-TW"])("maps %s to traditional Chinese", (tag) => {
    expect(resolveBrowserLocale([tag])).toBe("zh-Hant");
  });

  it("matches supported non-Chinese languages and respects preference order", () => {
    expect(resolveBrowserLocale(["ja-JP", "zh-TW", "zh-CN"])).toBe("ja");
    expect(resolveBrowserLocale(["fr-FR", "zh-TW", "zh-CN"])).toBe("zh-Hant");
    expect(resolveBrowserLocale(["fr-FR", "de-DE"])).toBeUndefined();
  });
});
