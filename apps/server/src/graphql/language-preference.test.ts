import { graphql } from "graphql";
import { beforeEach, describe, expect, test } from "vitest";
import { setupDocumentTest } from "~/testing/document-test";
import { schema } from "./schema";
import type { GraphQLContext } from "./context";

const mutation = `mutation SetPreferredLocale($locale: String!) {
  setPreferredLocale(locale: $locale) { id preferredLocale }
}`;

describe("language preference GraphQL contract", () => {
  let fixture: Awaited<ReturnType<typeof setupDocumentTest>>;
  beforeEach(async ({ onTestFinished }) => {
    fixture = await setupDocumentTest(onTestFinished);
  });
  const execute = (context: GraphQLContext, locale: string, userId: string | null = "owner") =>
    graphql({
      schema,
      source: mutation,
      variableValues: { locale },
      contextValue: { ...context, userId },
    });

  test.each(["auto", "en", "ko", "ja", "zh-Hans", "zh-Hant"])(
    "stores the strict %s preference on the normalized viewer",
    async (locale) => {
      const result = await execute(fixture.context, locale);
      expect(result.errors).toBeUndefined();
      const viewer = await graphql({
        schema,
        source: "{ viewer { id preferredLocale } }",
        contextValue: fixture.context,
      });
      expect(result.data?.setPreferredLocale).toEqual(viewer.data?.viewer);
      expect(result.data?.setPreferredLocale).toMatchObject({ preferredLocale: locale });
      expect(
        fixture.sqlite.prepare("SELECT preferred_locale FROM user WHERE id = 'other'").get()
          ?.preferred_locale,
      ).toBe("auto");
    },
  );

  test("rejects an unsupported preference without writing", async () => {
    const result = await execute(fixture.context, "fr");
    expect(result.errors?.[0]?.extensions.code).toBe("BAD_USER_INPUT");
    expect(
      fixture.sqlite.prepare("SELECT preferred_locale FROM user WHERE id = 'owner'").get()
        ?.preferred_locale,
    ).toBe("auto");
  });

  test("rejects unauthenticated changes", async () => {
    const result = await execute(fixture.context, "ko", null);
    expect(result.errors?.[0]?.extensions.code).toBe("UNAUTHENTICATED");
  });
});
