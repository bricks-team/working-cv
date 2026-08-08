import { describe, expect, it } from "vitest";
import { getSkillCandidates, getSkillLabel } from "./constants";

describe("skill presets", () => {
  it("stores locale-independent values and resolves labels for the viewer locale", () => {
    const research = getSkillCandidates("ko").find((candidate) => candidate.label === "리서치");

    expect(research).toEqual({ label: "리서치", value: "preset:research" });
    expect(getSkillLabel("preset:research", "en")).toBe("Research");
    expect(getSkillLabel("preset:research", "ko")).toBe("리서치");
  });

  it("leaves user-authored values unchanged", () => {
    expect(getSkillLabel("My custom craft", "ko")).toBe("My custom craft");
  });
});
