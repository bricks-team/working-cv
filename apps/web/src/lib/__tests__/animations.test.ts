import { describe, expect, it } from "vitest";
import { fadeIn } from "../animations";

describe("fadeIn", () => {
  it("uses opacity and transform without blurring content", () => {
    expect(fadeIn(0.15)).toEqual({
      animate: { opacity: 1, transform: "translateY(0)" },
      initial: { opacity: 0, transform: "translateY(4px)" },
      transition: { delay: 0.15, duration: 0.35, ease: "easeOut" },
    });
  });

  it("renders immediately when reduced motion is requested", () => {
    expect(fadeIn(0.45, true)).toEqual({
      animate: { opacity: 1 },
      initial: false,
      transition: { duration: 0 },
    });
  });
});
