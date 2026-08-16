import { execute, parse } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { schema } from "./schema";

const { mockSet, mockUpdate, mockWhere } = vi.hoisted(() => {
  const mockWhere = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const mockSet = vi.fn().mockReturnValue({ where: mockWhere });
  return { mockSet, mockUpdate: vi.fn().mockReturnValue({ set: mockSet }), mockWhere };
});

const mutation = parse(`
  mutation SetPreferredLocale($locale: String!) {
    setPreferredLocale(locale: $locale) {
      locale
    }
  }
`);

function makeContext(userId: string | null) {
  return {
    db: { update: mockUpdate },
    documentCipher: {},
    session: userId ? { user: { id: userId } } : null,
    userId,
  };
}

describe("language preference GraphQL contract", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(["auto", "en", "ko", "ja", "zh-Hans", "zh-Hant"])(
    "stores the strict %s preference for the authenticated user",
    async (locale) => {
      const result = await execute({
        contextValue: makeContext("user-1"),
        document: mutation,
        schema,
        variableValues: { locale },
      });

      expect(result.errors).toBeUndefined();
      expect(result.data).toEqual({ setPreferredLocale: { locale } });
      expect(mockSet).toHaveBeenCalledWith(expect.objectContaining({ preferredLocale: locale }));
      expect(mockWhere).toHaveBeenCalledOnce();
    },
  );

  it("rejects an unsupported preference without writing", async () => {
    const result = await execute({
      contextValue: makeContext("user-1"),
      document: mutation,
      schema,
      variableValues: { locale: "fr" },
    });

    expect(result.errors?.[0]?.extensions?.code).toBe("BAD_USER_INPUT");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated changes", async () => {
    const result = await execute({
      contextValue: makeContext(null),
      document: mutation,
      schema,
      variableValues: { locale: "ko" },
    });

    expect(result.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
