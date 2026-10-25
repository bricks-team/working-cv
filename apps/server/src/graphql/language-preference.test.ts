import { graphql } from "graphql";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDocumentTestContext } from "~/testing/local-d1";
import { schema } from "./schema";

const mutation = `mutation SetPreferredLocale($locale: String!) {
  setPreferredLocale(locale: $locale) { id preferredLocale }
}`;

describe("language preference GraphQL contract", () => {
  let fixture: Awaited<ReturnType<typeof createDocumentTestContext>>;
  beforeEach(async () => {
    fixture = await createDocumentTestContext();
  });
  afterEach(() => fixture.sqlite.close());
  const execute = (locale: string, userId: string | null = "owner") =>
    graphql({
      schema,
      source: mutation,
      variableValues: { locale },
      contextValue: { ...fixture.context, userId },
    });

  it.each(["auto", "en", "ko", "ja", "zh-Hans", "zh-Hant"])(
    "stores the strict %s preference on the normalized viewer",
    async (locale) => {
      const result = await execute(locale);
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

  it("rejects an unsupported preference without writing", async () => {
    const result = await execute("fr");
    expect(result.errors?.[0]?.extensions.code).toBe("BAD_USER_INPUT");
    expect(
      fixture.sqlite.prepare("SELECT preferred_locale FROM user WHERE id = 'owner'").get()
        ?.preferred_locale,
    ).toBe("auto");
  });

  it("rejects unauthenticated changes", async () => {
    const result = await execute("ko", null);
    expect(result.errors?.[0]?.extensions.code).toBe("UNAUTHENTICATED");
  });
});
