import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { getDb } from "./db";
import { createCvDocumentCipher, encryptedCvDocumentKeyId } from "./cv-document-crypto";
import {
  loadCvHistory,
  loadCvRevision,
  publishCvDocument,
  syncPublishedCvDocument,
  restoreCvRevision,
  saveCvDocument,
} from "./cv-documents";
import type { GraphQLContext } from "./graphql/context";
import { createLocalD1 } from "./testing/local-d1";

describe("CV document persistence", () => {
  let database: ReturnType<typeof createLocalD1>;
  let context: GraphQLContext;
  const document = { ...createEmptyCvDocument(), profile: { displayName: "Owner" } };
  const save = (expectedRevision: number, value = document) =>
    saveCvDocument(context, { expectedRevision, payload: JSON.stringify(value), version: 1 });

  beforeEach(async () => {
    database = createLocalD1();
    database.sqlite.exec(
      "INSERT INTO user (id,name,email,username) VALUES ('owner','Owner','owner@example.com','owner'), ('other','Other','other@example.com','other')",
    );
    context = {
      bindings: { DB: database.binding },
      db: getDb(database.binding),
      userId: "owner",
      session: null,
      documentCipher: await createCvDocumentCipher({
        activeKeyId: "v1",
        keys: { v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
      }),
    };
  });
  afterEach(() => database.sqlite.close());

  it("persists papers in encrypted D1 history and filters hidden papers on publication", async () => {
    const paper = {
      id: "paper",
      title: "Storage research",
      authors: "A. Author",
      venue: "Systems",
      startDate: "2026-10",
      url: "https://example.com/paper",
      description: "Summary",
      showInCv: true,
    };
    const value = {
      ...document,
      papers: [paper, { ...paper, id: "hidden", showInCv: false }],
      paperOrder: ["hidden", "paper"],
    };
    await save(0, value);
    expect(JSON.parse((await loadCvRevision(context, 1))?.payload ?? "null")).toEqual(value);
    await publishCvDocument(context, {
      expectedRevision: 1,
      expectedPublication: null,
      publicUrlEnabled: true,
    });
    const published = database.sqlite.prepare("SELECT payload FROM public_cv").get();
    expect(JSON.parse(String(published?.payload))).toMatchObject({
      papers: [paper],
      paperOrder: ["paper"],
    });
    await save(1, { ...value, papers: [], paperOrder: [] });
    await restoreCvRevision(context, 1, 2);
    expect(JSON.parse((await loadCvRevision(context, 3))?.payload ?? "null")).toEqual(value);
  });

  it("atomically stores encrypted revisions and rejects a stale writer", async () => {
    expect((await save(0)).document.revision).toBe(1);
    expect(
      (await save(1, { ...document, profile: { displayName: "Latest" } })).document.revision,
    ).toBe(2);
    await expect(save(1)).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    await expect(save(0)).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    const history = await loadCvHistory(context);
    expect(history.map((entry) => entry.revision)).toEqual([2, 1]);
    expect(
      JSON.parse((await loadCvRevision(context, 2))?.payload ?? "null").profile.displayName,
    ).toBe("Latest");
    const stored = database.sqlite.prepare("SELECT payload FROM cv_document").get();
    expect(encryptedCvDocumentKeyId(String(stored?.payload))).toBe("v1");
  });

  it("preserves an existing document before its first history-aware edit", async () => {
    const payload = await context.documentCipher.encrypt(JSON.stringify(document), "owner", 1);
    database.sqlite
      .prepare("INSERT INTO cv_document (user_id,payload,version,revision) VALUES ('owner',?,1,1)")
      .run(payload);
    const beforeSave = Math.floor(Date.now() / 1000) * 1000;
    await save(1, { ...document, profile: { displayName: "Changed" } });
    const history = await loadCvHistory(context);
    expect(history.map((entry) => entry.revision)).toEqual([2, 1]);
    expect(
      history.find((entry) => entry.revision === 1)?.createdAt.getTime(),
    ).toBeGreaterThanOrEqual(beforeSave);
    expect(
      JSON.parse((await loadCvRevision(context, 1))?.payload ?? "null").profile.displayName,
    ).toBe("Owner");
  });

  it("does not create a document from a nonexistent expected revision", async () => {
    await expect(save(5)).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    expect(await loadCvHistory(context)).toEqual([]);
  });

  it("rejects malformed documents before writing", async () => {
    for (const payload of [
      "{}",
      "invalid-json",
      JSON.stringify({
        ...document,
        profile: { links: [{ label: "Unsafe", url: "javascript:alert(1)" }] },
      }),
    ]) {
      // eslint-disable-next-line no-await-in-loop -- Each rejection is verified before the next input.
      await expect(
        saveCvDocument(context, { payload, version: 1, expectedRevision: 0 }),
      ).rejects.toMatchObject({ extensions: { code: "BAD_USER_INPUT" } });
    }
    expect(await loadCvHistory(context)).toEqual([]);
  });

  it("publishes the saved revision and excludes hidden content", async () => {
    const value = {
      ...document,
      projects: [
        { id: "visible", title: "Public", showInCv: true },
        { id: "hidden", title: "Secret", showInCv: false },
      ],
      projectOrder: ["hidden", "visible"],
    };
    await save(0, value);
    await publishCvDocument(context, { expectedRevision: 1, publicUrlEnabled: false });
    const row = database.sqlite.prepare("SELECT * FROM public_cv").get();
    expect(row?.public_url_enabled).toBe(0);
    expect(row?.discoverable).toBe(0);
    expect(row?.document_revision).toBe(1);
    expect(row?.payload).not.toContain("Secret");
    await save(1);
    await expect(
      publishCvDocument(context, { expectedRevision: 1, publicUrlEnabled: true }),
    ).rejects.toMatchObject({
      extensions: { code: "CONFLICT" },
    });
    await syncPublishedCvDocument(context, {
      expectedRevision: 2,
      expectedShareToken: String(row?.share_token),
    });
    const updated = database.sqlite.prepare("SELECT * FROM public_cv").get();
    expect(updated?.public_url_enabled).toBe(0);
    expect(updated?.share_token).toBe(row?.share_token);
  });

  it("restores as a new private revision without publishing", async () => {
    await save(0);
    await publishCvDocument(context, { expectedRevision: 1, publicUrlEnabled: true });
    await save(1, { ...document, profile: { displayName: "Changed" } });
    const restored = await restoreCvRevision(context, 1, 2);
    expect(restored.document.revision).toBe(3);
    expect(JSON.parse(restored.document.payload).profile.displayName).toBe("Owner");
    expect(
      database.sqlite.prepare("SELECT document_revision FROM public_cv").get()?.document_revision,
    ).toBe(1);
    expect((await loadCvHistory(context))[0]?.source).toBe("restore");
  });

  it("bounds history and prevents access across accounts", async () => {
    for (let revision = 0; revision < 52; revision++) {
      // eslint-disable-next-line no-await-in-loop -- Each write requires the preceding revision.
      await save(revision);
    }
    expect(await loadCvHistory(context)).toHaveLength(50);
    expect(await loadCvRevision(context, 1)).toBeNull();
    expect(await loadCvRevision({ ...context, userId: "other" }, 52)).toBeNull();
    await expect(restoreCvRevision({ ...context, userId: "other" }, 52, 0)).rejects.toThrow(
      "Revision not found",
    );
  });

  it("blocks writes and publication when deletion has begun", async () => {
    await save(0);
    database.sqlite.exec("UPDATE user SET deletion_requested_at=1 WHERE id='owner'");
    await expect(save(1)).rejects.toThrow("The CV changed");
    await expect(
      publishCvDocument(context, { expectedRevision: 1, publicUrlEnabled: true }),
    ).rejects.toThrow("The CV changed");
    expect(await loadCvHistory(context)).toHaveLength(1);
  });
});
