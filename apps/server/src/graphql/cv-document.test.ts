import { execute, parse } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { schema } from "./schema";

const { mockConflict, mockCvDocumentFindFirst, mockInsert, mockPublicFindFirst, mockValues } =
  vi.hoisted(() => {
    const mockConflict = vi.fn().mockResolvedValue(undefined);
    const mockValues = vi.fn().mockReturnValue({ onConflictDoUpdate: mockConflict });

    return {
      mockConflict,
      mockCvDocumentFindFirst: vi.fn(),
      mockInsert: vi.fn().mockReturnValue({ values: mockValues }),
      mockPublicFindFirst: vi.fn(),
      mockValues,
    };
  });

const DOCUMENT_QUERY = `
  query Viewer {
    viewer {
      document {
        payload
        version
      }
    }
  }
`;

const SAVE_MUTATION = `
  mutation Save($input: CvDocumentInput!) {
    saveDocument(input: $input) {
      id
      document {
        payload
        version
      }
    }
  }
`;

const input = {
  payload: '{"profile":{"displayName":"Ada"}}',
  version: 1,
};

function makeContext(userId: string | null) {
  return {
    db: {
      insert: mockInsert,
      query: {
        cvDocument: { findFirst: mockCvDocumentFindFirst },
        publicCv: { findFirst: mockPublicFindFirst },
      },
    },
    profileCache: new Map(),
    session: userId ? { session: { createdAt: new Date() }, user: { id: userId } } : null,
    userId,
  };
}

describe("CV document GraphQL contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConflict.mockResolvedValue(undefined);
  });

  it("returns only the authenticated user's document", async () => {
    mockCvDocumentFindFirst.mockResolvedValue({ userId: "user-1", ...input });

    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(DOCUMENT_QUERY),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ viewer: { document: input } });
  });

  it("does not expose a document without authentication", async () => {
    const result = await execute({
      contextValue: makeContext(null),
      document: parse(DOCUMENT_QUERY),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ viewer: null });
    expect(mockCvDocumentFindFirst).not.toHaveBeenCalled();
  });

  it("upserts readable JSON for the authenticated owner", async () => {
    mockCvDocumentFindFirst.mockResolvedValue({ userId: "user-1", ...input });

    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(SAVE_MUTATION),
      schema,
      variableValues: { input },
    });

    expect(result.errors).toBeUndefined();
    expect(mockValues).toHaveBeenCalledWith({ userId: "user-1", ...input });
  });

  it("rejects saving without authentication", async () => {
    const result = await execute({
      contextValue: makeContext(null),
      document: parse(SAVE_MUTATION),
      schema,
      variableValues: { input },
    });

    expect(result.errors?.[0]?.message).toBe("Unauthorized");
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid JSON", { payload: "not-json", version: 1 }],
    ["an unsupported version", { payload: "{}", version: 2 }],
    [
      "a payload larger than the storage boundary",
      { payload: `{"value":"${"A".repeat(1_000_001)}"}`, version: 1 },
    ],
  ])("rejects %s", async (_label, invalidInput) => {
    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(SAVE_MUTATION),
      schema,
      variableValues: { input: invalidInput },
    });

    expect(result.errors?.[0]?.extensions?.code).toBe("BAD_USER_INPUT");
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
