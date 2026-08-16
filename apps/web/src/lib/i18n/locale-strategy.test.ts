import { describe, expect, it } from "vitest";
import { extractLocaleFromRequestAsync } from "~/paraglide/runtime";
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

  it("uses the locale cookie before browser language negotiation on the server", async () => {
    const request = new Request("https://working.cv/dashboard", {
      headers: {
        "accept-language": "en-US",
        cookie: "OTHER=value; PARAGLIDE_LOCALE=ko",
      },
    });

    await expect(extractLocaleFromRequestAsync(request)).resolves.toBe("ko");
  });
});
