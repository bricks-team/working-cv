import { execute, parse } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { schema } from "../schema";

const {
  mockConflict,
  mockDelete,
  mockDeleteWhere,
  mockEncryptedFindFirst,
  mockAccountRecoveryFindFirst,
  mockBatch,
  mockPublicFindFirst,
  mockUpdate,
  mockUsernameRedirectFindFirst,
  mockInsert,
  mockUserFindFirst,
  mockValues,
} = vi.hoisted(() => {
  const mockConflict = vi.fn().mockResolvedValue(undefined);
  const mockValues = vi.fn().mockReturnValue({ onConflictDoUpdate: mockConflict });
  const mockDeleteWhere = vi.fn().mockResolvedValue(undefined);
  const mockUpdateWhere = vi.fn().mockResolvedValue(undefined);
  const mockUpdateSet = vi.fn().mockReturnValue({ where: mockUpdateWhere });
  return {
    mockConflict,
    mockDelete: vi.fn().mockReturnValue({ where: mockDeleteWhere }),
    mockDeleteWhere,
    mockEncryptedFindFirst: vi.fn(),
    mockAccountRecoveryFindFirst: vi.fn(),
    mockBatch: vi.fn().mockResolvedValue([]),
    mockInsert: vi.fn().mockReturnValue({ values: mockValues }),
    mockPublicFindFirst: vi.fn(),
    mockUpdate: vi.fn().mockReturnValue({ set: mockUpdateSet }),
    mockUsernameRedirectFindFirst: vi.fn(),
    mockUserFindFirst: vi.fn(),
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
  nonce: "nonce",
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
      query: {
        encryptedCvDocument: { findFirst: mockEncryptedFindFirst },
        accountRecoveryKey: { findFirst: mockAccountRecoveryFindFirst },
        publicCv: { findFirst: mockPublicFindFirst },
        user: { findFirst: mockUserFindFirst },
        usernameRedirect: { findFirst: mockUsernameRedirectFindFirst },
      },
    },
    profileCache: new Map(),
    session: userId ? { user: { id: userId } } : null,
    userId,
    accountRecoveryKek: undefined as string | undefined,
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
    mockAccountRecoveryFindFirst.mockResolvedValue(mockValues.mock.calls.at(-1)?.[0]);
    const recovery = await execute({
      contextValue: context,
      document: parse("mutation { recoverAccountKey }"),
      schema,
    });
    expect(recovery.data).toEqual({ recoverAccountKey: documentKey });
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

  it("returns the explicitly published public snapshot", async () => {
    mockUserFindFirst.mockResolvedValue({ id: "user-1", username: "ada" });
    mockPublicFindFirst.mockResolvedValue({
      payload: '{"profile":{"displayName":"Public name"}}',
      userId: "user-1",
      version: 1,
    });

    const result = await execute({
      contextValue: makeContext(null),
      document: parse(
        `query Public { cvByUsername(username: "ada") { publicSnapshot { payload version } } }`,
      ),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toMatchObject({
      cvByUsername: {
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
    mockUserFindFirst.mockResolvedValue({ id: "user-1", username: "ada" });
    mockPublicFindFirst.mockResolvedValue({
      payload: '{"profile":{"displayName":"Public name"}}',
      userId: "user-1",
      version: 1,
    });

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

  it("changes the authenticated username while reserving the previous username", async () => {
    mockUserFindFirst.mockResolvedValue({ id: "user-1", username: "ada" });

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
    expect(mockBatch).toHaveBeenCalledOnce();
  });

  it("returns the canonical username for an active previous public URL", async () => {
    mockUserFindFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "user-1",
      username: "grace",
    });
    mockUsernameRedirectFindFirst.mockResolvedValue({ userId: "user-1" });

    const result = await execute({
      contextValue: makeContext(null),
      document: parse(`query PublicPrevious {
        cvByUsername(username: "ada") {
          canonicalUsername
          redirected
        }
      }`),
      schema,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({
      cvByUsername: { canonicalUsername: "grace", redirected: true },
    });
  });
});
