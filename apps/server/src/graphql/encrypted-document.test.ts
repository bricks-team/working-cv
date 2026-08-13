import { execute, parse } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { schema } from "./schema";

const {
  mockConflict,
  mockBatch,
  mockDelete,
  mockDeleteWhere,
  mockEncryptedFindFirst,
  mockAccountRecoveryFindFirst,
  mockPublicFindFirst,
  mockSelect,
  mockSelectLimit,
  mockUpdate,
  mockInsert,
  mockValues,
} = vi.hoisted(() => {
  const mockConflict = vi.fn().mockResolvedValue(undefined);
  const mockValues = vi.fn().mockReturnValue({ onConflictDoUpdate: mockConflict });
  const mockDeleteWhere = vi.fn().mockResolvedValue(undefined);
  const mockUpdateWhere = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const mockUpdateSet = vi.fn().mockReturnValue({ where: mockUpdateWhere });
  const mockSelectLimit = vi.fn();
  const mockSelectOrderBy = vi.fn().mockReturnValue({ limit: mockSelectLimit });
  const mockSelectWhere = vi
    .fn()
    .mockReturnValue({ limit: mockSelectLimit, orderBy: mockSelectOrderBy });
  const mockInnerJoin = vi.fn().mockReturnValue({ where: mockSelectWhere });
  const mockSelectFrom = vi.fn().mockReturnValue({ innerJoin: mockInnerJoin });
  return {
    mockBatch: vi.fn().mockResolvedValue(undefined),
    mockConflict,
    mockDelete: vi.fn().mockReturnValue({ where: mockDeleteWhere }),
    mockDeleteWhere,
    mockEncryptedFindFirst: vi.fn(),
    mockAccountRecoveryFindFirst: vi.fn(),
    mockInsert: vi.fn().mockReturnValue({ values: mockValues }),
    mockPublicFindFirst: vi.fn(),
    mockSelect: vi.fn().mockReturnValue({ from: mockSelectFrom }),
    mockSelectLimit,
    mockUpdate: vi.fn().mockReturnValue({ set: mockUpdateSet }),
    mockValues,
  };
});

const DOCUMENT_QUERY = `
  query Viewer {
    viewer {
      encryptedDocument {
        algorithm
        ciphertext
        nonce
        schemaVersion
        version
      }
    }
  }
`;

const SAVE_MUTATION = `
  mutation Save($input: EncryptedDocumentInput!) {
    saveEncryptedDocument(input: $input) {
      id
      encryptedDocument {
        ciphertext
      }
    }
  }
`;

const input = {
  algorithm: "AES-256-GCM",
  ciphertext: "ciphertext",
  nonce: "AAAAAAAAAAAAAAAA",
  schemaVersion: 1,
  version: 1,
};

function makeContext(userId: string | null) {
  return {
    db: {
      batch: mockBatch,
      delete: mockDelete,
      update: mockUpdate,
      insert: mockInsert,
      select: mockSelect,
      query: {
        encryptedCvDocument: { findFirst: mockEncryptedFindFirst },
        accountRecoveryKey: { findFirst: mockAccountRecoveryFindFirst },
        publicCv: { findFirst: mockPublicFindFirst },
      },
    },
    profileCache: new Map(),
    session: userId ? { session: { createdAt: new Date() }, user: { id: userId } } : null,
    userId,
    accountRecoveryKek: undefined as string | undefined,
    accountRecoveryKekNext: undefined as string | undefined,
    recoveryRateLimit: undefined as { limit: ReturnType<typeof vi.fn> } | undefined,
    securityEvents: undefined,
  };
}

describe("encrypted document GraphQL contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConflict.mockResolvedValue(undefined);
  });

  it("stores and recovers a document key only for the authenticated owner", async () => {
    const documentKey = "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=";
    const kek = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    const context = makeContext("user-1");
    context.accountRecoveryKek = kek;
    const enable = await execute({
      contextValue: context,
      document: parse(
        `mutation Enable($key: String!) { enableAccountRecovery(documentKey: $key) { id } }`,
      ),
      schema,
      variableValues: { key: documentKey },
    });

    expect(enable.errors).toBeUndefined();
    expect(mockInsert).toHaveBeenCalled();
    const stored = mockValues.mock.calls.at(-1)?.[0];
    expect(stored).toMatchObject({ keyId: "v2", version: 2 });
    mockAccountRecoveryFindFirst.mockResolvedValue(stored);
    const recover = await execute({
      contextValue: context,
      document: parse("mutation { recoverAccountKey }"),
      schema,
    });

    expect(recover.errors).toBeUndefined();
    expect(recover.data).toEqual({ recoverAccountKey: documentKey });
  });

  it("wraps account recovery while saving an encrypted document when a key is provided", async () => {
    const documentKey = "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=";
    const kek = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    const context = makeContext("user-1");
    context.accountRecoveryKek = kek;

    const result = await execute({
      contextValue: context,
      document: parse(`
        mutation Save($input: EncryptedDocumentInput!, $documentKey: String) {
          saveEncryptedDocument(input: $input, documentKey: $documentKey) {
            id
            accountRecovery { available enabled }
          }
        }
      `),
      schema,
      variableValues: { input, documentKey },
    });

    expect(result.errors).toBeUndefined();
    expect(mockInsert).toHaveBeenCalledTimes(2);
    expect(mockBatch).toHaveBeenCalledOnce();
    expect(mockValues.mock.calls.at(-1)?.[0]).toMatchObject({ keyId: "v2", version: 2 });
    mockAccountRecoveryFindFirst.mockResolvedValue(mockValues.mock.calls.at(-1)?.[0]);
    const recovery = await execute({
      contextValue: context,
      document: parse("mutation { recoverAccountKey }"),
      schema,
    });
    expect(recovery.data).toEqual({ recoverAccountKey: documentKey });
  });

  it("requires a recently created session before releasing a document key", async () => {
    const context = makeContext("user-1");
    context.accountRecoveryKek = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    if (context.session) {
      context.session.session.createdAt = new Date(Date.now() - 5 * 60 * 1000);
    }

    const result = await execute({
      contextValue: context,
      document: parse("mutation { recoverAccountKey }"),
      schema,
    });

    expect(result.errors?.[0]?.extensions?.code).toBe("RECENT_AUTH_REQUIRED");
    expect(mockAccountRecoveryFindFirst).not.toHaveBeenCalled();
  });

  it("uses the next KEK identifier when a rotation is staged", async () => {
    const context = makeContext("user-1");
    context.accountRecoveryKek = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    context.accountRecoveryKekNext = "AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI=";

    const result = await execute({
      contextValue: context,
      document: parse(
        `mutation Enable($key: String!) { enableAccountRecovery(documentKey: $key) { id } }`,
      ),
      schema,
      variableValues: { key: "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=" },
    });

    expect(result.errors).toBeUndefined();
    expect(mockValues.mock.calls.at(-1)?.[0]).toMatchObject({ keyId: "v3", version: 2 });
  });

  it("rate limits account recovery before unwrapping the key", async () => {
    const context = makeContext("user-1");
    context.accountRecoveryKek = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    context.recoveryRateLimit = { limit: vi.fn().mockResolvedValue({ success: false }) };
    mockAccountRecoveryFindFirst.mockResolvedValue({
      algorithm: "AES-256-GCM",
      ciphertext: "invalid",
      keyId: "legacy-v1",
      nonce: "invalid",
      userId: "user-1",
      version: 1,
    });

    const result = await execute({
      contextValue: context,
      document: parse("mutation { recoverAccountKey }"),
      schema,
    });

    expect(result.errors?.[0]?.extensions?.code).toBe("RATE_LIMITED");
    expect(context.recoveryRateLimit.limit).toHaveBeenCalledWith({ key: "user-1" });
  });

  it("returns only the authenticated user's encrypted envelope", async () => {
    mockEncryptedFindFirst.mockResolvedValue({ userId: "user-1", ...input });

    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(DOCUMENT_QUERY),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({ viewer: { encryptedDocument: input } });
  });

  it("rejects saving an envelope without authentication", async () => {
    const result = await execute({
      contextValue: makeContext(null),
      document: parse(SAVE_MUTATION),
      schema,
      variableValues: { input },
    });

    expect(result.errors?.[0]?.message).toBe("Unauthorized");
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("upserts the envelope without receiving private CV fields", async () => {
    mockEncryptedFindFirst.mockResolvedValue({ userId: "user-1", ...input });

    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(SAVE_MUTATION),
      schema,
      variableValues: { input },
    });

    expect(result.errors).toBeUndefined();
    expect(mockInsert).toHaveBeenCalled();
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1", ...input }),
    );
  });

  it("rejects an encrypted envelope larger than the storage boundary", async () => {
    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(SAVE_MUTATION),
      schema,
      variableValues: { input: { ...input, ciphertext: "A".repeat(1_400_001) } },
    });

    expect(result.errors?.[0]?.extensions?.code).toBe("BAD_USER_INPUT");
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("returns the explicitly published public snapshot", async () => {
    mockSelectLimit.mockResolvedValue([
      {
        avatarUrl: "https://api.working.cv/avatars/user-1",
        discoverable: false,
        payload: '{"profile":{"displayName":"Public name"}}',
        userId: "user-1",
        version: 1,
      },
    ]);

    const result = await execute({
      contextValue: makeContext(null),
      document: parse(
        `query Public { cvByUsername(username: "ada") { avatarUrl publicSnapshot { payload version } } }`,
      ),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({
      cvByUsername: {
        avatarUrl: "https://api.working.cv/avatars/user-1",
        publicSnapshot: {
          payload: '{"profile":{"displayName":"Public name"}}',
          version: 1,
        },
      },
    });
  });

  it("does not expose owner-only CV data through a public username lookup", async () => {
    mockEncryptedFindFirst.mockResolvedValue({ userId: "user-1", ...input });
    mockAccountRecoveryFindFirst.mockResolvedValue({ userId: "user-1" });
    mockSelectLimit.mockResolvedValue([
      {
        discoverable: false,
        payload: '{"profile":{"displayName":"Public name"}}',
        userId: "user-1",
        version: 1,
      },
    ]);

    const result = await execute({
      contextValue: makeContext(null),
      document: parse(`query Public {
        cvByUsername(username: "ada") {
          accountRecovery { available enabled }
          encryptedDocument { ciphertext }
          publicSnapshot { payload }
        }
      }`),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({
      cvByUsername: {
        accountRecovery: { available: false, enabled: false },
        encryptedDocument: null,
        publicSnapshot: { payload: '{"profile":{"displayName":"Public name"}}' },
      },
    });
  });

  it("reports whether account recovery is available for the authenticated owner", async () => {
    mockAccountRecoveryFindFirst.mockResolvedValue(null);
    const context = makeContext("user-1");
    context.accountRecoveryKek = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

    const result = await execute({
      contextValue: context,
      document: parse(`query Viewer {
        viewer {
          accountRecovery { available enabled }
        }
      }`),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({
      viewer: { accountRecovery: { available: true, enabled: false } },
    });
  });

  it("deletes the authenticated user's public snapshot when unpublishing", async () => {
    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse("mutation { unpublishCv { id } }"),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({ unpublishCv: { id: expect.any(String) } });
    expect(mockDelete).toHaveBeenCalled();
    expect(mockDeleteWhere).toHaveBeenCalled();
  });

  it("changes the authenticated username", async () => {
    const result = await execute({
      contextValue: makeContext("user-1"),
      document: parse(`mutation ChangeUsername($username: String!) {
        changeUsername(input: { username: $username }) {
          username
        }
      }`),
      schema,
      variableValues: { username: "grace" },
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ changeUsername: { username: "grace" } });
    expect(mockUpdate).toHaveBeenCalledOnce();
  });

  it.each(["apple", "аррӏе", "عربي", "ａｐｐｌｅ"])(
    "rejects protected or non-ASCII username %s at the server boundary",
    async (username) => {
      const result = await execute({
        contextValue: makeContext("user-1"),
        document: parse(`mutation ChangeUsername($username: String!) {
          changeUsername(input: { username: $username }) { username }
        }`),
        schema,
        variableValues: { username },
      });

      expect(result.errors?.[0]?.extensions?.code).toBe("BAD_USER_INPUT");
      expect(mockUpdate).not.toHaveBeenCalled();
    },
  );

  it("publishes bounded listing metadata and enables Explore separately", async () => {
    const context = makeContext("user-1");
    const publish = await execute({
      contextValue: context,
      document: parse(`mutation Publish($input: PublicCvInput!) {
        publishCv(input: $input) { id }
      }`),
      schema,
      variableValues: {
        input: {
          displayName: " Ada Lovelace ",
          headline: "Engineer",
          location: "London",
          payload: "{}",
          version: 1,
        },
      },
    });
    const discover = await execute({
      contextValue: context,
      document: parse("mutation { setCvDiscoverability(discoverable: true) { id } }"),
      schema,
    });

    expect(publish.errors).toBeUndefined();
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({ displayName: "Ada Lovelace", userId: "user-1" }),
    );
    expect(discover.errors).toBeUndefined();
    expect(mockUpdate).toHaveBeenCalled();
  });
});
