// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyLanguagePreference,
  isLanguagePreference,
  readAppliedLanguagePreference,
  readLanguagePreferenceCookie,
} from "./language-preference";

afterEach(() => {
  document.cookie = "PARAGLIDE_LOCALE=; path=/; max-age=0";
  document.cookie = "WORKING_CV_LANGUAGE_PREFERENCE=; path=/; max-age=0";
  vi.restoreAllMocks();
});

describe("language preference", () => {
  it("accepts only automatic and supported locales", () => {
    expect(["auto", "en", "ko", "ja", "zh-Hans", "zh-Hant"].every(isLanguagePreference)).toBe(true);
    expect(isLanguagePreference("fr")).toBe(false);
  });

  it("reads only the Paraglide locale cookie", () => {
    expect(readLanguagePreferenceCookie("theme=dark; PARAGLIDE_LOCALE=zh-Hant")).toBe("zh-Hant");
    expect(readLanguagePreferenceCookie("PARAGLIDE_LOCALE=fr")).toBeNull();
  });

  it("writes an explicit preference and avoids a redundant reload", () => {
    const reload = vi.fn();

    expect(applyLanguagePreference("ko", reload)).toBe(true);
    expect(readLanguagePreferenceCookie()).toBe("ko");
    expect(readAppliedLanguagePreference()).toBe("ko");
    expect(reload).toHaveBeenCalledOnce();

    expect(applyLanguagePreference("ko", reload)).toBe(false);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("removes the preference when automatic detection is selected", () => {
    Object.defineProperty(navigator, "languages", { configurable: true, value: ["ko-KR"] });
    document.cookie = "PARAGLIDE_LOCALE=ja; path=/";
    const reload = vi.fn();

    expect(applyLanguagePreference("auto", reload)).toBe(true);
    expect(readLanguagePreferenceCookie()).toBeNull();
    expect(readAppliedLanguagePreference()).toBe("auto");
    expect(reload).toHaveBeenCalledOnce();
  });

  it("reloads when automatic mode no longer matches the active locale", () => {
    Object.defineProperty(navigator, "languages", { configurable: true, value: ["ko-KR"] });
    document.cookie = "PARAGLIDE_LOCALE=en; path=/";
    document.cookie = "WORKING_CV_LANGUAGE_PREFERENCE=auto; path=/";
    const reload = vi.fn();

    expect(applyLanguagePreference("auto", reload)).toBe(true);
    expect(readLanguagePreferenceCookie()).toBeNull();
    expect(readAppliedLanguagePreference()).toBe("auto");
    expect(reload).toHaveBeenCalledOnce();
  });

  it("keeps the browser-derived locale stable after automatic mode is applied", () => {
    Object.defineProperty(navigator, "languages", { configurable: true, value: ["en-US"] });
    document.cookie = "PARAGLIDE_LOCALE=en; path=/";
    document.cookie = "WORKING_CV_LANGUAGE_PREFERENCE=auto; path=/";
    const reload = vi.fn();

    expect(applyLanguagePreference("auto", reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("marks a fresh automatic preference without reloading", () => {
    Object.defineProperty(navigator, "languages", { configurable: true, value: ["en-US"] });
    const reload = vi.fn();

    expect(applyLanguagePreference("auto", reload)).toBe(false);
    expect(readAppliedLanguagePreference()).toBe("auto");
    expect(reload).not.toHaveBeenCalled();
  });
});
