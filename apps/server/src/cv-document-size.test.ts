import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createEmptyCvDocument,
  cvDocumentMaxBytes,
  parseCvDocumentPayload,
} from "@working-cv/cv-document";
import { createDocumentTestContext } from "./testing/local-d1";
import { publishCvDocument, saveCvDocument, syncPublishedCvDocument } from "./cv-documents";
import { applyCvVariant, saveCvVariant } from "./cv-variants";

function sizedPayload(bytes: number, withImages = false) {
  const projects = Array.from({ length: 20 }, (_, index) => ({
    id: String(index),
    title: "Project",
    showInCv: true,
    description: index < 19 ? "a".repeat(50_000) : "",
    ...(withImages
      ? { images: [{ id: "00000000-0000-4000-8000-000000000001", width: 1000, height: 1000 }] }
      : {}),
  }));
  const document = { profile: null, positions: [], positionOrder: [], projectOrder: [], projects };
  const tail = projects.at(-1);
  if (!tail) throw new Error("Missing document padding target");
  tail.description = "a".repeat(
    bytes - new TextEncoder().encode(JSON.stringify(document)).byteLength,
  );
  return JSON.stringify(document);
}

describe("stored CV size boundaries", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>>;
  beforeEach(async () => {
    fixture = await createDocumentTestContext();
    await saveCvDocument(fixture.context, {
      expectedRevision: 0,
      payload: JSON.stringify(createEmptyCvDocument()),
      version: 1,
    });
  });
  afterEach(() => fixture.sqlite.close());

  it("rejects canonical expansion before changing the current document or its history", async () => {
    const payload = sizedPayload(cvDocumentMaxBytes + 30, true).replaceAll(":1000", ":1e3");
    expect(new TextEncoder().encode(payload).byteLength).toBe(cvDocumentMaxBytes - 10);
    const original = fixture.sqlite.prepare("SELECT * FROM cv_document").get();
    await expect(
      saveCvDocument(fixture.context, { expectedRevision: 1, payload, version: 1 }),
    ).rejects.toMatchObject({ extensions: { code: "BAD_USER_INPUT" } });
    expect(fixture.sqlite.prepare("SELECT * FROM cv_document").get()).toEqual(original);
    expect(
      fixture.sqlite.prepare("SELECT count(*) AS total FROM cv_document_revision").get()?.total,
    ).toBe(1);
  });

  it("keeps maximum-sized saves, publications and saved versions within the recovery contract", async () => {
    const payload = sizedPayload(cvDocumentMaxBytes);
    const saved = await saveCvDocument(fixture.context, {
      expectedRevision: 1,
      payload,
      version: 1,
    });
    await publishCvDocument(fixture.context, { expectedRevision: 2, publicUrlEnabled: true });
    const snapshot = await fixture.context.db.query.publicCv.findFirst();
    if (!snapshot?.shareToken) throw new Error("Missing publication");
    expect(new TextEncoder().encode(snapshot.payload).byteLength).toBe(cvDocumentMaxBytes);
    expect(parseCvDocumentPayload(snapshot.payload, snapshot.version)).toEqual(
      parseCvDocumentPayload(saved.document.payload, saved.document.version),
    );
    const variant = await saveCvVariant(fixture.context, {
      name: "Application",
      locale: "en",
      expectedRevision: 2,
    });
    const restored = await applyCvVariant(fixture.context, variant.id, 2);
    expect(restored.document.revision).toBe(3);
    expect(parseCvDocumentPayload(restored.document.payload, restored.document.version)).toEqual(
      parseCvDocumentPayload(payload, 1),
    );
    await syncPublishedCvDocument(fixture.context, {
      expectedRevision: 3,
      expectedShareToken: snapshot.shareToken,
    });
    const synced = await fixture.context.db.query.publicCv.findFirst();
    expect(synced?.documentRevision).toBe(3);
    expect(synced?.payload).toBe(snapshot.payload);
  });

  it.each(["oversized", "canonical-expansion"] as const)(
    "prevents an existing %s payload from being published or copied into a saved version",
    async (kind) => {
      const payload =
        kind === "oversized"
          ? sizedPayload(cvDocumentMaxBytes + 1)
          : sizedPayload(cvDocumentMaxBytes + 30, true).replaceAll(":1000", ":1e3");
      const encrypted = await fixture.context.documentCipher.encrypt(payload, "owner", 1);
      fixture.sqlite
        .prepare("UPDATE cv_document SET payload = ? WHERE user_id='owner'")
        .run(encrypted);
      await expect(
        publishCvDocument(fixture.context, { expectedRevision: 1, publicUrlEnabled: true }),
      ).rejects.toMatchObject({ extensions: { code: "BAD_USER_INPUT" } });
      await expect(
        saveCvVariant(fixture.context, { name: "Invalid", locale: "en", expectedRevision: 1 }),
      ).rejects.toMatchObject({ extensions: { code: "BAD_USER_INPUT" } });
      expect(fixture.sqlite.prepare("SELECT count(*) AS total FROM public_cv").get()?.total).toBe(
        0,
      );
      expect(fixture.sqlite.prepare("SELECT count(*) AS total FROM cv_variant").get()?.total).toBe(
        0,
      );
    },
  );
});
