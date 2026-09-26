import { describe, expect, it } from "vitest";
import { isCvImageObjectKey } from "./cv-image-key";

const imageId = "11111111-1111-4111-8111-111111111111";
const generation = "22222222-2222-4222-8222-222222222222";
const objectKey = `cv-images/owner/${imageId}.${generation}.webp`;

describe("CV image physical key ownership", () => {
  it("accepts a distinct immutable generation owned by the logical image owner", () => {
    expect(isCvImageObjectKey("owner", imageId, objectKey)).toBe(true);
  });

  it.each([
    ["other", imageId, objectKey],
    ["owner", generation, objectKey],
    ["owner", imageId, `cv-images/owner/${imageId}.webp`],
    ["owner", imageId, `cv-images/owner/${imageId}.generation.webp`],
    ["owner", imageId, objectKey + "/extra"],
    ["../owner", imageId, `cv-images/../owner/${imageId}.${generation}.webp`],
  ])("rejects a mismatched or unsafe registry path", (userId, id, key) => {
    expect(isCvImageObjectKey(userId, id, key)).toBe(false);
  });
});
