import { beforeEach, describe, expect, test } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { setupDocumentTest } from "../testing/document-test";
import { publishCvDocument, saveCvDocument } from "../cv-documents";
import { saveCvVariant } from "../cv-variants";
import { loadCv, loadCvDocument, loadPublicCv } from "../graphql/data";
import { ownerData } from "./owner-data";
import type { GraphQLContext } from "../graphql/context";

describe("authenticated owner data boundary", () => {
  let fixture: Awaited<ReturnType<typeof setupDocumentTest>>;
  beforeEach(async ({ onTestFinished }) => {
    fixture = await setupDocumentTest(onTestFinished);
  });
  async function seed(context: GraphQLContext, userId: string) {
    const ctx = { ...context, userId };
    const document = { ...createEmptyCvDocument(), profile: { displayName: userId } };
    await saveCvDocument(ctx, {
      payload: JSON.stringify(document),
      version: 1,
      expectedRevision: 0,
    });
    await publishCvDocument(ctx, { expectedRevision: 1, publicUrlEnabled: true });
    const variant = await saveCvVariant(ctx, { name: userId, locale: "en", expectedRevision: 1 });
    return { data: ownerData(ctx), document, variant };
  }

  test("rejects anonymous access before consulting the database", async () => {
    const ctx = { ...fixture.context, userId: null };
    expect(() => ownerData(ctx)).toThrow("Unauthorized");
    await expect(loadCv(ctx)).rejects.toMatchObject({ extensions: { code: "UNAUTHENTICATED" } });
    await expect(loadCvDocument(ctx)).rejects.toThrow("Unauthorized");
    await expect(loadPublicCv(ctx)).rejects.toThrow("Unauthorized");
  });

  test("binds reads and writes to the captured owner even with another account's IDs and extra input fields", async () => {
    const owner = await seed(fixture.context, "owner");
    const other = await seed(fixture.context, "other");
    const original = {
      profile: await other.data.profile(),
      document: await other.data.document(),
      publication: await other.data.publication(),
      revision: await other.data.revision(1),
      variant: await other.data.variant(other.variant.id),
    };
    expect(await owner.data.profile()).toMatchObject({ id: "owner" });
    expect(await owner.data.document()).toMatchObject({ userId: "owner" });
    expect(await owner.data.revision(1)).toMatchObject({ userId: "owner" });
    expect(await owner.data.variant(other.variant.id)).toBeUndefined();
    expect(await owner.data.deleteVariant(other.variant.id)).toBe(false);
    expect(await owner.data.variants()).toMatchObject([{ id: owner.variant.id }]);
    expect(await owner.data.variantCount()).toBe(1);

    const profile = { username: "updated-owner", id: "other", email: "overwrite@example.com" };
    await owner.data.updateProfile(profile);
    await owner.data.setDiscoverability(true);
    await owner.data.rotateShareToken();
    const publication = await owner.data.publication();
    if (!publication || !original.publication) throw new Error("Expected publications");
    const input = { ...publication, userId: "other", headline: "Updated", updatedAt: new Date() };
    expect(
      await owner.data.syncPublication(
        input,
        owner.document,
        original.publication.shareToken ?? "",
      ),
    ).toBe(false);
    expect(
      await owner.data.syncPublication(input, owner.document, publication.shareToken ?? ""),
    ).toBe(true);
    expect(
      await owner.data.publish(input, owner.document, false, {
        shareToken: publication.shareToken ?? "",
        publicUrlEnabled: true,
      }),
    ).toBe(true);
    await saveCvDocument(fixture.context, {
      payload: JSON.stringify(owner.document),
      version: 1,
      expectedRevision: 1,
    });
    expect(await owner.data.history()).toHaveLength(2);
    await owner.data.deleteVariant(owner.variant.id);
    await owner.data.unpublish();

    expect(await other.data.profile()).toEqual(original.profile);
    expect(await other.data.document()).toEqual(original.document);
    expect(await other.data.publication()).toEqual(original.publication);
    expect(await other.data.revision(1)).toEqual(original.revision);
    expect(await other.data.variant(other.variant.id)).toEqual(original.variant);
    expect(await other.data.history()).toHaveLength(1);
    expect(await owner.data.profile()).toMatchObject({ id: "owner", username: "updated-owner" });
  });

  test("keeps a created scope fixed when the calling context changes", async () => {
    await seed(fixture.context, "owner");
    await seed(fixture.context, "other");
    const ctx = { ...fixture.context };
    const data = ownerData(ctx);
    ctx.userId = "other";
    expect(await data.profile()).toMatchObject({ id: "owner" });
    expect(await data.document()).toMatchObject({ userId: "owner" });
    await data.updateProfile({ preferredLocale: "ko" });
    expect(await ownerData(ctx).profile()).toMatchObject({ id: "other", preferredLocale: "auto" });
  });
});
