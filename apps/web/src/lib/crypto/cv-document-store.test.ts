import { describe, expect, it } from "vitest";
import {
  addPositionToDocument,
  createEmptyCvDocument,
  deletePositionFromDocument,
  reorderCvDocument,
  serializePublicCv,
  updateProfileInDocument,
} from "./cv-document-store";

describe("CV document state", () => {
  it("creates an empty document with stable ordering arrays", () => {
    expect(createEmptyCvDocument()).toEqual({
      positionOrder: [],
      positions: [],
      profile: null,
      projectOrder: [],
      projects: [],
    });
  });

  it("updates profile and position ordering without mutating the previous document", () => {
    const initial = createEmptyCvDocument();
    const withProfile = updateProfileInDocument(initial, { displayName: "Ada" });
    const withPosition = addPositionToDocument(withProfile, {
      company: "Engine Co",
      id: "position-1",
      role: "Engineer",
      startDate: "2024",
    });
    const reordered = reorderCvDocument(withPosition, ["position-1"], []);
    const withoutPosition = deletePositionFromDocument(reordered, "position-1");

    expect(initial).toEqual(createEmptyCvDocument());
    expect(withoutPosition).toMatchObject({ profile: { displayName: "Ada" }, positions: [] });
    expect(withoutPosition.positionOrder).toEqual([]);
  });

  it("serializes the decrypted document for an explicit public publication", () => {
    const document = updateProfileInDocument(createEmptyCvDocument(), {
      displayName: "Public name",
    });

    expect(JSON.parse(serializePublicCv(document))).toEqual(document);
  });
});
