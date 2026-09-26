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
  const publish = (publicUrlEnabled?: boolean) =>
    graphql({
      schema,
      source: PUBLISH,
      contextValue: fixture.context,
      variableValues: { input: { expectedRevision: 1, publicUrlEnabled } },
    });

  it("opens the public address explicitly", async () => {
    const result = await publish(true);
    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({
      publishCv: { publicSnapshot: { publicUrlEnabled: true, documentRevision: 1 } },
    });
  });

  it("drops discovery when switching to link-only and preserves that state on routine publication", async () => {
    await publish(true);
    fixture.sqlite.exec("UPDATE public_cv SET discoverable=1");
    await publish(false);
    const result = await publish();
    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({
      publishCv: { publicSnapshot: { publicUrlEnabled: false, discoverable: false } },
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
      variableValues: { input: { expectedRevision: 1 } },
    });
    expect(anonymous.errors?.[0]?.extensions.code).toBe("UNAUTHENTICATED");
  });
});
