import { describe, expect, it } from "vitest";
import { m } from "~/paraglide/messages.js";
import { getLocale, locales } from "~/paraglide/runtime.js";

describe("Paraglide runtime", () => {
  it("formats parameterized messages for each supported locale", () => {
    expect(m.accessibility_drag_over({ position: 3 }, { locale: "en" })).toBe(
      "Item is at position 3",
    );
    expect(m.accessibility_drag_over({ position: 3 }, { locale: "ko" })).toBe(
      "항목이 3번째 위치에 있어요",
    );
    expect(m.employment_type_full_time({}, { locale: "ja" })).toBe("正社員");
    expect(m.employment_type_full_time({}, { locale: "zh-Hans" })).toBe("全职");
    expect(m.employment_type_full_time({}, { locale: "zh-Hant" })).toBe("全職");
  });

  it("exposes the configured locales and default runtime locale", () => {
    expect(locales).toEqual(["en", "ko", "ja", "zh-Hans", "zh-Hant"]);
    expect(getLocale()).toBe("en");
  });
});
