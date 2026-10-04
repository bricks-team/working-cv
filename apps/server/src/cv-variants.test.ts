import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createDocumentTestContext } from "./testing/local-d1";
import { encryptedCvDocumentKeyId } from "./cv-document-crypto";
import { publishCvDocument, saveCvDocument } from "./cv-documents";
import {
  applyCvVariant,
  deleteCvVariant,
  listCvVariants,
  loadCvVariant,
  saveCvVariant,
} from "./cv-variants";

const payload = JSON.stringify({ ...createEmptyCvDocument(), profile: { displayName: "Ada" } });
describe("saved CV versions", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>>;
  beforeEach(async () => {
    fixture = await createDocumentTestContext();
    await saveCvDocument(fixture.context, { payload, version: 1, expectedRevision: 0 });
  });
  afterEach(() => fixture.sqlite.close());

  it("stores encrypted content and restores as a new private revision", async () => {
    await publishCvDocument(fixture.context, { expectedRevision: 1, publicUrlEnabled: true });
    const { id } = await saveCvVariant(fixture.context, {
      name: "  Engineering  ",
      locale: "en",
      expectedRevision: 1,
    });
    const stored = fixture.sqlite.prepare("SELECT payload FROM cv_variant WHERE id = ?").get(id);
    expect(encryptedCvDocumentKeyId(String(stored?.payload))).toBe("v1");
    expect(await listCvVariants(fixture.context)).toMatchObject([
      { name: "Engineering", locale: "en" },
    ]);
    const saved = await applyCvVariant(fixture.context, id, 1);
    expect(saved.document.revision).toBe(2);
    expect(JSON.parse(saved.document.payload).profile.displayName).toBe("Ada");
    expect(
      fixture.sqlite.prepare("SELECT document_revision FROM public_cv").get()?.document_revision,
    ).toBe(1);
    expect(
      fixture.sqlite.prepare("SELECT source FROM cv_document_revision WHERE revision=2").get()
        ?.source,
    ).toBe("saved-version");
  });

  it("keeps another account from viewing, applying or deleting a saved version", async () => {
    const { id } = await saveCvVariant(fixture.context, {
      name: "Private",
      locale: "ko",
      expectedRevision: 1,
    });
    const other = { ...fixture.context, userId: "other" };
    expect(await listCvVariants(other)).toEqual([]);
    expect(await loadCvVariant(other, id)).toBeNull();
    await expect(applyCvVariant(other, id, 0)).rejects.toThrow("Saved version not found");
    expect(await deleteCvVariant(other, id)).toBe(false);
    expect(await loadCvVariant(fixture.context, id)).not.toBeNull();
  });

  it("rejects stale revisions and malformed PDF options", async () => {
    await expect(
      saveCvVariant(fixture.context, { name: "Old", locale: "en", expectedRevision: 0 }),
    ).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    await expect(
      saveCvVariant(fixture.context, { name: "Bad", locale: "fr", expectedRevision: 1 }),
    ).rejects.toThrow("Invalid saved version");
    await expect(
      saveCvVariant(fixture.context, {
        name: "Bad",
        locale: "en",
        expectedRevision: 1,
        pdfOptions: "{}",
      }),
    ).rejects.toThrow("Invalid PDF options");
    expect(await listCvVariants(fixture.context)).toEqual([]);
  });

  it("atomically enforces the saved version quota and deletion releases a slot", async () => {
    for (let index = 0; index < 20; index++)
      // eslint-disable-next-line no-await-in-loop -- Each save fills one quota slot.
      await saveCvVariant(fixture.context, {
        name: String(index),
        locale: "en",
        expectedRevision: 1,
      });
    await expect(
      saveCvVariant(fixture.context, { name: "Over quota", locale: "en", expectedRevision: 1 }),
    ).rejects.toThrow("Keep up to 20");
    const [first] = await listCvVariants(fixture.context);
    if (!first) throw new Error("Expected a saved version");
    expect(await deleteCvVariant(fixture.context, first.id)).toBe(true);
    await expect(
      saveCvVariant(fixture.context, { name: "Replacement", locale: "en", expectedRevision: 1 }),
    ).resolves.toHaveProperty("id");
  });
});
