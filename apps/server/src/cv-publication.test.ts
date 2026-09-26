import { createEmptyCvDocument } from "@working-cv/cv-document";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publishCvDocument, saveCvDocument, syncPublishedCvDocument } from "./cv-documents";
import { createDocumentTestContext } from "./testing/local-d1";

describe("publication concurrency", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>>;
  const publication = () => {
    const row = fixture.sqlite
      .prepare("SELECT share_token, public_url_enabled FROM public_cv")
      .get();
    if (!row) throw new Error("Expected a publication");
    return {
      shareToken: String(row.share_token),
      publicUrlEnabled: Boolean(row.public_url_enabled),
    };
  };
  beforeEach(async () => {
    fixture = await createDocumentTestContext();
    await saveCvDocument(fixture.context, {
      expectedRevision: 0,
      version: 1,
      payload: JSON.stringify(createEmptyCvDocument()),
    });
    await publishCvDocument(fixture.context, { expectedRevision: 1, publicUrlEnabled: false });
  });
  afterEach(() => fixture.sqlite.close());

  it("does not recreate a publication when a stale editor saves after another tab unpublishes", async () => {
    const previous = publication();
    fixture.sqlite.exec("DELETE FROM public_cv");
    await saveCvDocument(fixture.context, {
      expectedRevision: 1,
      version: 1,
      payload: JSON.stringify({
        ...createEmptyCvDocument(),
        profile: { displayName: "Private edit" },
      }),
    });
    await expect(
      syncPublishedCvDocument(fixture.context, {
        expectedRevision: 2,
        expectedShareToken: previous.shareToken,
      }),
    ).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    expect(fixture.sqlite.prepare("SELECT * FROM public_cv").all()).toEqual([]);
    expect(fixture.sqlite.prepare("SELECT revision FROM cv_document").get()?.revision).toBe(2);
  });

  it("preserves visibility during sync and rejects a token rotated while the snapshot is prepared", async () => {
    const previous = publication();
    fixture.sqlite.exec("UPDATE public_cv SET public_url_enabled=1, discoverable=1");
    await syncPublishedCvDocument(fixture.context, {
      expectedRevision: 1,
      expectedShareToken: previous.shareToken,
    });
    expect(
      fixture.sqlite.prepare("SELECT public_url_enabled, discoverable FROM public_cv").get(),
    ).toMatchObject({ public_url_enabled: 1, discoverable: 1 });
    const decrypt = fixture.context.documentCipher.decrypt.bind(fixture.context.documentCipher);
    fixture.context.documentCipher.decrypt = async (...args) => {
      const result = await decrypt(...args);
      fixture.sqlite.exec(
        "UPDATE public_cv SET share_token='rotated-token', public_url_enabled=0, discoverable=0",
      );
      return result;
    };
    await expect(
      syncPublishedCvDocument(fixture.context, {
        expectedRevision: 1,
        expectedShareToken: previous.shareToken,
      }),
    ).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    expect(publication()).toEqual({ shareToken: "rotated-token", publicUrlEnabled: false });
  });

  it("rejects explicit publication when the reviewed visibility or token has changed", async () => {
    const previous = publication();
    fixture.sqlite.exec("UPDATE public_cv SET public_url_enabled=1");
    await expect(
      publishCvDocument(fixture.context, {
        expectedRevision: 1,
        publicUrlEnabled: false,
        expectedPublication: previous,
      }),
    ).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    fixture.sqlite.exec("UPDATE public_cv SET public_url_enabled=0, share_token='rotated-token'");
    await expect(
      publishCvDocument(fixture.context, {
        expectedRevision: 1,
        publicUrlEnabled: true,
        expectedPublication: previous,
      }),
    ).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    expect(publication()).toEqual({ shareToken: "rotated-token", publicUrlEnabled: false });
  });

  it("creates a snapshot only when the reviewed private state is still current", async () => {
    await expect(
      publishCvDocument(fixture.context, {
        expectedRevision: 1,
        publicUrlEnabled: true,
        expectedPublication: null,
      }),
    ).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    const previous = publication();
    fixture.sqlite.exec("DELETE FROM public_cv");
    await expect(
      publishCvDocument(fixture.context, {
        expectedRevision: 1,
        publicUrlEnabled: true,
        expectedPublication: previous,
      }),
    ).rejects.toMatchObject({ extensions: { code: "CONFLICT" } });
    await publishCvDocument(fixture.context, {
      expectedRevision: 1,
      publicUrlEnabled: false,
      expectedPublication: null,
    });
    expect(publication().publicUrlEnabled).toBe(false);
    expect(publication().shareToken).not.toBe(previous.shareToken);
  });
});
