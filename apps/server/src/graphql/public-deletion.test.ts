import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createTestKv } from "~/testing/test-kv";
import { createDocumentTestContext } from "~/testing/local-d1";
import { publishCvDocument, saveCvDocument } from "~/cv-documents";
import {
  loadDiscoverableCvs,
  loadPublicCvByShareToken,
  loadPublicCvByUsername,
  loadRecentCvs,
} from "./data";

describe("public data after deletion and database recovery", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>>;
  beforeEach(async () => {
    fixture = await createDocumentTestContext();
    await saveCvDocument(fixture.context, {
      expectedRevision: 0,
      version: 1,
      payload: JSON.stringify(createEmptyCvDocument()),
    });
    await publishCvDocument(fixture.context, { expectedRevision: 1, publicUrlEnabled: true });
    fixture.sqlite.exec("UPDATE public_cv SET discoverable=1");
  });
  afterEach(() => fixture.sqlite.close());

  it("hides a restored database row when its deletion remains recorded in KV", async () => {
    const token = fixture.sqlite.prepare("SELECT share_token FROM public_cv").get()
      ?.share_token as string;
    expect(await loadPublicCvByUsername(fixture.context, "owner")).not.toBeNull();
    expect(await loadPublicCvByShareToken(fixture.context, token)).not.toBeNull();
    fixture.context.bindings.OAUTH_KV = createTestKv("2026-09-26T00:00:00.000Z");
    expect(await loadPublicCvByUsername(fixture.context, "owner")).toBeNull();
    expect(await loadPublicCvByShareToken(fixture.context, token)).toBeNull();
    expect(await loadDiscoverableCvs(fixture.context, null, 24)).toEqual({
      items: [],
      nextCursor: null,
    });
    expect(await loadRecentCvs(fixture.context, 24)).toEqual([]);
  });

  it("does not serve public data when the deletion ledger cannot be checked", async () => {
    fixture.context.bindings.OAUTH_KV = createTestKv(new Error("KV unavailable"));
    await expect(loadPublicCvByUsername(fixture.context, "owner")).rejects.toThrow(
      "KV unavailable",
    );
  });
});
