import { act, renderHook } from "@testing-library/react";
import { Observable } from "relay-runtime";
import { afterEach, expect, it, vi } from "vitest";
import { DirectorySearchCache } from "./directory-search-cache";
import { useDirectorySearch } from "./use-directory-search";

const locale = vi.hoisted(() => ({ value: "en" }));
vi.mock("~/paraglide/runtime", () => ({ getLocale: () => locale.value }));

afterEach(() => {
  locale.value = "en";
});

it("debounces input, cancels stale requests, and reuses results per locale", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const cache = new DirectorySearchCache<string>();
  const cancelled = vi.fn();
  const fetchResults = vi.fn((search: string, language: string) =>
    Observable.create<readonly string[]>((sink) => {
      const timer = setTimeout(() => {
        sink.next([`${language}:${search}`]);
        sink.complete();
      }, 200);
      return () => {
        clearTimeout(timer);
        cancelled(search);
      };
    }),
  );
  const { result, rerender } = renderHook(
    ({ search }) => useDirectorySearch(search, cache, fetchResults),
    { initialProps: { search: "a" } },
  );

  act(() => vi.advanceTimersByTime(120));
  expect(fetchResults).not.toHaveBeenCalled();
  rerender({ search: "Ap" });
  rerender({ search: "APPLE" });
  act(() => vi.advanceTimersByTime(120));
  expect(fetchResults).toHaveBeenCalledExactlyOnceWith("apple", "en");

  rerender({ search: "pear" });
  expect(cancelled).toHaveBeenCalledWith("apple");
  act(() => vi.advanceTimersByTime(320));
  expect(result.current).toEqual({ isSearching: false, results: ["en:pear"] });
  expect(cache.get("en", "apple")).toBeUndefined();

  rerender({ search: "" });
  expect(result.current.results).toEqual([]);
  rerender({ search: " pear " });
  expect(result.current.results).toEqual(["en:pear"]);
  expect(fetchResults).toHaveBeenCalledTimes(2);

  locale.value = "ko";
  rerender({ search: "pear" });
  act(() => vi.advanceTimersByTime(320));
  expect(result.current.results).toEqual(["ko:pear"]);
  expect(fetchResults).toHaveBeenLastCalledWith("pear", "ko");
});

it("clears failed searches and cancels pending work on unmount", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const cache = new DirectorySearchCache<string>();
  const fetchResults = vi.fn(() =>
    Observable.create<readonly string[]>((sink) => sink.error(new Error("Unavailable"))),
  );
  const { result, rerender, unmount } = renderHook(
    ({ search }) => useDirectorySearch(search, cache, fetchResults),
    { initialProps: { search: "apple" } },
  );
  act(() => vi.advanceTimersByTime(120));
  expect(result.current).toEqual({ isSearching: false, results: [] });
  rerender({ search: "pear" });
  unmount();
  act(() => vi.runAllTimers());
  expect(fetchResults).toHaveBeenCalledTimes(1);
});
