import { describe, expect, it, vi } from "vitest";

describe("repository test lifecycle", { concurrent: false, shuffle: false }, () => {
  const port = { read: () => "original" };
  const originalGlobal = Object.getOwnPropertyDescriptor(globalThis, "workingCvLifecycle");
  const originalEnvironment = process.env.WORKING_CV_TEST_LIFECYCLE;
  let cleanupObserved = false;

  it("keeps the test runtime available until resource cleanup finishes", ({ onTestFinished }) => {
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date("2000-01-01T00:00:00Z"));
    vi.spyOn(port, "read").mockReturnValue("stubbed");
    vi.stubGlobal("workingCvLifecycle", "stubbed");
    vi.stubEnv("WORKING_CV_TEST_LIFECYCLE", "stubbed");
    const release = vi.fn();
    const timeout = setTimeout(release, 10_000);
    onTestFinished(() => {
      expect(vi.isFakeTimers()).toBe(true);
      expect(port.read()).toBe("stubbed");
      expect(process.env.WORKING_CV_TEST_LIFECYCLE).toBe("stubbed");
      expect(Object.getOwnPropertyDescriptor(globalThis, "workingCvLifecycle")?.value).toBe(
        "stubbed",
      );
      clearTimeout(timeout);
      release();
      cleanupObserved = true;
    });
    expect(Date.now()).toBe(946684800000);
    expect(release).not.toHaveBeenCalled();
  });

  it("restores clocks, spies, globals, and environment before the next case", () => {
    expect(cleanupObserved).toBe(true);
    expect(vi.isFakeTimers()).toBe(false);
    expect(port.read()).toBe("original");
    expect(process.env.WORKING_CV_TEST_LIFECYCLE).toBe(originalEnvironment);
    expect(Object.getOwnPropertyDescriptor(globalThis, "workingCvLifecycle")).toEqual(
      originalGlobal,
    );
  });
});
