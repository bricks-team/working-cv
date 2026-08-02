import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("preserves non-conflicting semantic utilities", () => {
    expect(cn("text-body-small", "text-foreground-neutral")).toBe(
      "text-body-small text-foreground-neutral",
    );
  });

  it("ignores empty conditional values while preserving caller classes", () => {
    expect(cn("rounded-[var(--radius-control)]", false, null, undefined, "custom")).toBe(
      "rounded-[var(--radius-control)] custom",
    );
  });
});
