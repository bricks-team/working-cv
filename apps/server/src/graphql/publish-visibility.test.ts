import { graphql } from "graphql";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { saveCvDocument } from "~/cv-documents";
import { createDocumentTestContext } from "~/testing/local-d1";
import { schema } from "./schema";

const PUBLISH = `mutation Publish($input: PublicCvInput!) { publishCv(input: $input) { publicSnapshot { publicUrlEnabled discoverable documentRevision payload } } }`;

describe("publishCv visibility contract", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>>;
  beforeEach(async () => {
    fixture = await createDocumentTestContext();
    await saveCvDocument(fixture.context, {
      expectedRevision: 0,
      version: 1,
      payload: JSON.stringify(createEmptyCvDocument()),
    });
  });
  afterEach(() => fixture.sqlite.close());
  const publish = (publicUrlEnabled: boolean) => {
    const previous = fixture.sqlite
      .prepare("SELECT share_token, public_url_enabled FROM public_cv")
      .get();
    return graphql({
      schema,
      source: PUBLISH,
      contextValue: fixture.context,
      variableValues: {
        input: {
          expectedRevision: 1,
          publicUrlEnabled,
          expectedPublication: previous
            ? {
                shareToken: previous.share_token,
                publicUrlEnabled: Boolean(previous.public_url_enabled),
              }
            : null,
        },
      },
    });
  };

  it("opens the public address explicitly", async () => {
    const result = await publish(true);
    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({
      publishCv: { publicSnapshot: { publicUrlEnabled: true, documentRevision: 1 } },
    });
  });

  it("drops discovery when switching to link-only and preserves that state during automatic synchronization", async () => {
    await publish(true);
    fixture.sqlite.exec("UPDATE public_cv SET discoverable=1");
    await publish(false);
    const previous = fixture.sqlite.prepare("SELECT share_token FROM public_cv").get();
    const result = await graphql({
      schema,
      source: `mutation Sync($input: SyncPublishedCvInput!) { syncPublishedCv(input: $input) { publicSnapshot { publicUrlEnabled discoverable } } }`,
      contextValue: fixture.context,
      variableValues: { input: { expectedRevision: 1, expectedShareToken: previous?.share_token } },
    });
    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({
      syncPublishedCv: { publicSnapshot: { publicUrlEnabled: false, discoverable: false } },
    });
  });

  it("does not accept arbitrary public payloads or anonymous publication", async () => {
    const malformed = await graphql({
      schema,
      source: PUBLISH,
      contextValue: fixture.context,
      variableValues: { input: { expectedRevision: 1, payload: "invalid-json" } },
    });
    expect(malformed.errors).toBeDefined();
    const anonymous = await graphql({
      schema,
      source: PUBLISH,
      contextValue: { ...fixture.context, userId: null },
      variableValues: { input: { expectedRevision: 1, publicUrlEnabled: true } },
    });
    expect(anonymous.errors?.[0]?.extensions.code).toBe("UNAUTHENTICATED");
  });
});
