import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getInitialLocale } from "../locale";
import { createTranslator } from "../messages";

describe("client locale", () => {
  it("prefers a valid locale cookie", () => {
    expect(getInitialLocale({ cookie: "NEXT_LOCALE=ko", language: "en-US" })).toBe("ko");
  });

  it("uses the browser language prefix when no valid cookie exists", () => {
    expect(getInitialLocale({ cookie: "NEXT_LOCALE=fr", language: "ko-KR" })).toBe("ko");
  });

  it("falls back to English for unsupported input", () => {
    expect(getInitialLocale({ cookie: "NEXT_LOCALE=fr", language: "fr-FR" })).toBe("en");
  });
});

describe("client translator", () => {
  it("interpolates values and resolves raw arrays", () => {
    const translate = createTranslator({
      greeting: "Hello, {name}",
      candidates: ["TypeScript", "React"],
    });

    expect(translate("greeting", { name: "Ada" })).toBe("Hello, Ada");
    expect(translate.raw("candidates")).toEqual(["TypeScript", "React"]);
  });

  it("renders multiple rich text tags in source order", () => {
    const translate = createTranslator({
      legal: "Read <terms>Terms</terms> and <privacy>Privacy</privacy>.",
    });

    const markup = renderToStaticMarkup(
      createElement(
        "p",
        null,
        translate.rich("legal", {
          privacy: (chunks) => createElement("a", { href: "/privacy" }, chunks),
          terms: (chunks) => createElement("a", { href: "/terms" }, chunks),
        }),
      ),
    );

    expect(markup).toBe(
      '<p>Read <a href="/terms">Terms</a> and <a href="/privacy">Privacy</a>.</p>',
    );
  });

  it("preserves unknown rich text tags as literal text", () => {
    const translate = createTranslator({ legal: "Read <unknown>this</unknown>." });

    const markup = renderToStaticMarkup(createElement("p", null, translate.rich("legal", {})));

    expect(markup).toBe("<p>Read &lt;unknown&gt;this&lt;/unknown&gt;.</p>");
  });
});
