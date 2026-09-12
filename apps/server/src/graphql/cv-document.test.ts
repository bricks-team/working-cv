import { execute, parse } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { schema } from "./schema";

const {
  mockConflict,
  mockCvDocumentFindFirst,
  mockDecrypt,
  mockEncrypt,
  mockInsert,
  mockPublicFindFirst,
  mockUserFindFirst,
  mockValues,
} = vi.hoisted(() => {
  const mockConflict = vi.fn().mockResolvedValue(undefined);
  const mockValues = vi.fn().mockReturnValue({ onConflictDoUpdate: mockConflict });

  return {
    mockConflict,
    mockCvDocumentFindFirst: vi.fn(),
    mockDecrypt: vi.fn(),
    mockEncrypt: vi.fn(),
    mockInsert: vi.fn().mockReturnValue({ values: mockValues }),
    mockPublicFindFirst: vi.fn(),
    mockUserFindFirst: vi.fn(),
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
  payload:
    '{"profile":{"address":"123 Main St, London","displayName":"Ada","phone":"+44 20 1234 5678"}}',
  version: 1,
};

function makeContext(userId: string | null) {
  return {
    db: {
      insert: mockInsert,
      query: {
        cvDocument: { findFirst: mockCvDocumentFindFirst },
        publicCv: { findFirst: mockPublicFindFirst },
        user: { findFirst: mockUserFindFirst },
      },
    },
    documentCipher: { decrypt: mockDecrypt, encrypt: mockEncrypt },
    profileCache: new Map(),
    session: userId ? { session: { createdAt: new Date() }, user: { id: userId } } : null,
    userId,
  };
}

describe("CV document GraphQL contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConflict.mockResolvedValue(undefined);
    mockDecrypt.mockResolvedValue(input.payload);
    mockEncrypt.mockResolvedValue('{"ciphertext":"encrypted"}');
    mockUserFindFirst.mockResolvedValue({ id: "user-1", image: null, username: "user-1" });
  });

  it("returns only the authenticated user's document", async () => {
    mockCvDocumentFindFirst.mockResolvedValue({
      payload: '{"ciphertext":"encrypted"}',
      userId: "user-1",
      version: 1,
    });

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

  it("upserts an encrypted document for the authenticated owner", async () => {
    mockCvDocumentFindFirst.mockResolvedValue({
      payload: '{"ciphertext":"encrypted"}',
      userId: "user-1",
      version: 1,
    });

    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(SAVE_MUTATION),
      schema,
      variableValues: { input },
    });

    expect(result.errors).toBeUndefined();
    expect(mockEncrypt).toHaveBeenCalledWith(input.payload, "user-1", 1);
    expect(mockValues).toHaveBeenCalledWith({
      payload: '{"ciphertext":"encrypted"}',
      userId: "user-1",
      version: 1,
    });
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
