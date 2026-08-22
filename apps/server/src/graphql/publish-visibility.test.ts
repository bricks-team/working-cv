import { execute, parse } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { schema } from "./schema";

const { mockConflict, mockInsert, mockPublicFindFirst, mockValues } = vi.hoisted(() => {
  const mockConflict = vi.fn().mockResolvedValue(undefined);
  const mockValues = vi.fn().mockReturnValue({ onConflictDoUpdate: mockConflict });

  return {
    mockConflict,
    mockInsert: vi.fn().mockReturnValue({ values: mockValues }),
    mockPublicFindFirst: vi.fn(),
    mockValues,
  };
});

const PUBLISH_MUTATION = `
  mutation Publish($input: PublicCvInput!) {
    publishCv(input: $input) {
      id
    }
  }
`;

const basePayload = { payload: '{"profile":{"displayName":"Ada"}}', version: 1 };

function makeContext(userId: string | null) {
  return {
    db: {
      insert: mockInsert,
      query: { publicCv: { findFirst: mockPublicFindFirst } },
    },
    profileCache: new Map(),
    session: userId ? { session: { createdAt: new Date() }, user: { id: userId } } : null,
    userId,
  };
}

async function publish(input: Record<string, unknown>) {
  return execute({
    contextValue: makeContext("user-1"),
    document: parse(PUBLISH_MUTATION),
    schema,
    variableValues: { input },
  });
}

describe("publishCv visibility contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConflict.mockResolvedValue(undefined);
  });

  it("opens the public address when the CV is made public", async () => {
    const result = await publish({ ...basePayload, publicUrlEnabled: true });

    expect(result.errors).toBeUndefined();
    expect(mockValues.mock.calls[0]?.[0]).toMatchObject({ publicUrlEnabled: true });
    expect(mockConflict.mock.calls[0]?.[0].set).toMatchObject({ publicUrlEnabled: true });
  });

  it("drops the CV out of the directory when it becomes link-only", async () => {
    const result = await publish({ ...basePayload, publicUrlEnabled: false });

    expect(result.errors).toBeUndefined();
    expect(mockConflict.mock.calls[0]?.[0].set).toMatchObject({
      discoverable: false,
      publicUrlEnabled: false,
    });
  });

  it("leaves the stored visibility untouched on a routine save", async () => {
    const result = await publish(basePayload);

    expect(result.errors).toBeUndefined();
    const written = mockConflict.mock.calls[0]?.[0].set;
    expect(written).not.toHaveProperty("publicUrlEnabled");
    expect(written).not.toHaveProperty("discoverable");
  });

  it("refuses to publish without authentication", async () => {
    const result = await execute({
      contextValue: makeContext(null),
      document: parse(PUBLISH_MUTATION),
      schema,
      variableValues: { input: { ...basePayload, publicUrlEnabled: true } },
    });

    expect(result.errors?.[0]?.message).toBeDefined();
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
