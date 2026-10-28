import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useCopyText } from "./use-copy-text";

describe("clipboard feedback", () => {
  it("reports success only for the value that reached the clipboard", async () => {
    let complete!: () => void;
    const writeText = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          complete = resolve;
        }),
    );
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { result, rerender } = renderHook((value) => useCopyText(value), { initialProps: "old" });
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.copy();
    });
    expect(result.current.copying).toBe(true);
    rerender("new");
    await act(async () => {
      complete();
      await pending;
    });
    expect(writeText).toHaveBeenCalledWith("old");
    expect(result.current.copied).toBe(false);
    expect(result.current.copying).toBe(false);
  });

  it("handles denial and permits a successful retry", async () => {
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error("denied"))
      .mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { result } = renderHook(() => useCopyText("current"));
    await act(() => result.current.copy());
    expect(result.current.failed).toBe(true);
    expect(result.current.copied).toBe(false);
    await act(() => result.current.copy());
    expect(result.current.failed).toBe(false);
    expect(result.current.copied).toBe(true);
  });

  it("handles an unavailable Clipboard API and ignores empty values", async () => {
    vi.stubGlobal("navigator", {});
    const { result, rerender } = renderHook((value) => useCopyText(value), { initialProps: "" });
    await act(() => result.current.copy());
    expect(result.current.failed).toBe(false);
    rerender("command");
    await act(() => result.current.copy());
    expect(result.current.failed).toBe(true);
  });
});
