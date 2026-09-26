import { graphql } from "graphql";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createEmptyCvDocument, parseCvDocument } from "@working-cv/cv-document";
import { createDocumentTestContext } from "~/testing/local-d1";
import { schema } from "./schema";

const SAVE = `mutation Save($input: CvDocumentInput!) { saveDocument(input: $input) { document { payload version revision } } }`;
const QUERY = `{ viewer { document { payload version revision } history { revision source } } }`;

describe("CV document GraphQL contract", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>>;
  const payload = JSON.stringify(
    parseCvDocument({ ...createEmptyCvDocument(), profile: { displayName: "Ada" } }),
  );
  beforeEach(async () => {
    fixture = await createDocumentTestContext();
  });
  afterEach(() => fixture.sqlite.close());
  const execute = (
    source: string,
    variables?: Record<string, unknown>,
    userId: string | null = "owner",
  ) =>
    graphql({
      schema,
      source,
      variableValues: variables,
      contextValue: { ...fixture.context, userId },
    });

  it("returns the saved encrypted owner's document and revision", async () => {
    const saved = await execute(SAVE, { input: { payload, version: 1, expectedRevision: 0 } });
    expect(saved.errors).toBeUndefined();
    expect(saved.data).toMatchObject({
      saveDocument: { document: { payload, version: 1, revision: 1 } },
    });
    expect((await execute(QUERY)).data).toMatchObject({
      viewer: { document: { payload, revision: 1 }, history: [{ revision: 1 }] },
    });
    expect((await execute(QUERY, undefined, "other")).data).toMatchObject({
      viewer: { document: null, history: [] },
    });
  });

  it("rejects unauthenticated reads and writes", async () => {
    expect((await execute(QUERY, undefined, null)).data).toEqual({ viewer: null });
    const saved = await execute(
      SAVE,
      { input: { payload, version: 1, expectedRevision: 0 } },
      null,
    );
    expect(saved.errors?.[0]?.extensions.code).toBe("UNAUTHENTICATED");
  });

  it.each([
    { payload: "not-json", version: 1 },
    { payload: "{}", version: 1 },
    { payload: "{}", version: 2 },
    { payload: "A".repeat(1_000_001), version: 1 },
  ])("rejects malformed input at the API boundary", async (input) => {
    const result = await execute(SAVE, { input: { ...input, expectedRevision: 0 } });
    expect(result.errors?.[0]?.extensions.code).toBe("BAD_USER_INPUT");
    expect(fixture.sqlite.prepare("SELECT count(*) AS count FROM cv_document").get()?.count).toBe(
      0,
    );
  });

  it("returns a conflict for an outdated revision", async () => {
    await execute(SAVE, { input: { payload, version: 1, expectedRevision: 0 } });
    expect(
      (await execute(SAVE, { input: { payload, version: 1, expectedRevision: 0 } })).errors?.[0]
        ?.extensions.code,
    ).toBe("CONFLICT");
  });
});
