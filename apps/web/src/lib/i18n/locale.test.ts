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
  });

  it("exposes the configured locales and default runtime locale", () => {
    expect(locales).toEqual(["en", "ko"]);
    expect(getLocale()).toBe("en");
  });
});
