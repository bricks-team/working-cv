import { describe, expect, it, vi } from "vitest";
import { consumeProfilePublicationNudge } from "./profile-publication-nudge";

describe("profile publication nudge", () => {
  it("is consumed once per account", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: vi.fn((key: string) => values.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => values.set(key, value)),
    };

    expect(consumeProfilePublicationNudge("first-user", storage)).toBe(true);
    expect(consumeProfilePublicationNudge("first-user", storage)).toBe(false);
    expect(consumeProfilePublicationNudge("second-user", storage)).toBe(true);
    expect(storage.setItem).toHaveBeenCalledTimes(2);
  });

  it("respects a nudge persisted by an earlier session", () => {
    const storage = {
      getItem: vi.fn(() => "shown"),
      setItem: vi.fn(),
    };

    expect(consumeProfilePublicationNudge("persisted-user", storage)).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("falls back to session memory when storage is unavailable", () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error("Storage unavailable");
      }),
      setItem: vi.fn(),
    };

    expect(consumeProfilePublicationNudge("private-browser-user", storage)).toBe(true);
    expect(consumeProfilePublicationNudge("private-browser-user", storage)).toBe(false);
  });
});
