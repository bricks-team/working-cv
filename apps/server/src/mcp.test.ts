import { afterEach, describe, expect, it, vi } from "vitest";
import type { ServerBindings } from "./env";
import { createMcpApiHandler } from "./mcp";
import { createLocalD1 } from "./testing/local-d1";
import { createTestKv } from "./testing/test-kv";
import { createTestOAuth } from "./testing/test-oauth";
import {
  MCP_ACCOUNT_DELETE_SCOPE,
  MCP_EDIT_SCOPE,
  MCP_MEDIA_DELETE_SCOPE,
  MCP_PUBLISH_SCOPE,
  MCP_READ_SCOPE,
  MCP_SCOPES,
} from "./oauth-permissions";

function executionContext() {
  return {
    abort: () => undefined,
    acceptWebSocket: () => undefined,
    exports: {},
    passThroughOnException: () => undefined,
    props: { scopes: MCP_SCOPES, userId: "user-1" },
    waitUntil: vi.fn(),
  };
}

function mcpRequest(method: string, params?: Record<string, unknown>) {
  return new Request("https://api.working.cv/mcp", {
    body: JSON.stringify({ id: 1, jsonrpc: "2.0", method, params }),
    headers: {
      accept: "application/json, text/event-stream",
      authorization: "Bearer test-token",
      "content-type": "application/json",
    },
    method: "POST",
  });
}

async function payload(response: Response) {
  const body = await response.text();
  const serialized = response.headers.get("content-type")?.includes("text/event-stream")
    ? body
        .split("\n")
        .find((line) => line.startsWith("data: "))
        ?.slice(6)
    : body;
  return JSON.parse(serialized ?? "null");
}

const databases: Array<ReturnType<typeof createLocalD1>> = [];
afterEach(() => {
  for (const database of databases.splice(0)) database.sqlite.close();
});

function setup(scopes: string[] = [...MCP_SCOPES]) {
  const accountIsActive = vi.fn().mockResolvedValue(true);
  const recordUsage = vi.fn().mockResolvedValue(undefined);
  const oauth = createTestOAuth();
  const unwrapToken = oauth.unwrapToken.mockResolvedValue({
    id: "token-1",
    createdAt: 1,
    expiresAt: 9999999999,
    grantId: "grant-1",
    grant: {
      clientId: "client-1",
      scope: [...MCP_SCOPES],
      props: { scopes: MCP_SCOPES, userId: "user-1" },
    },
    scope: scopes,
    userId: "user-1",
  });
  const bucket = {
    head: vi.fn(),
    createMultipartUpload: vi.fn(),
    resumeMultipartUpload: vi.fn(),
    delete: vi.fn().mockResolvedValue(undefined),
    get: vi.fn(),
    list: vi.fn().mockResolvedValue({ objects: [] }),
    put: vi.fn().mockResolvedValue({ key: "created" }),
  };
  const database = createLocalD1();
  databases.push(database);
  database.sqlite.exec(
    "INSERT INTO user (id,name,email) VALUES ('user-1','Owner','owner@example.com')",
  );
  const bindings: ServerBindings = {
    DB: database.binding,
    AVATARS: bucket,
    OAUTH_PROVIDER: oauth,
    OAUTH_KV: createTestKv(),
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: "https://api.example.com",
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  const handler = createMcpApiHandler({ accountIsActive, recordUsage });
  const request = (method: string, params?: Record<string, unknown>) =>
    handler.fetch(mcpRequest(method, params) as never, bindings, executionContext() as never);
  return { accountIsActive, bindings, bucket, handler, recordUsage, request, unwrapToken };
}

describe("MCP authentication and permissions", () => {
  it("advertises revision-aware saves and publishing from the saved document", async () => {
    const { request } = setup();
    const result = await payload(await request("tools/list"));
    const tools = result.result.tools as Array<{
      name: string;
      inputSchema: { properties: Record<string, unknown>; required: string[] };
    }>;
    const save = tools.find(({ name }) => name === "save_cv");
    const publish = tools.find(({ name }) => name === "publish_cv");
    expect(save?.inputSchema.required).toContain("expectedRevision");
    expect(publish?.inputSchema.required).toContain("expectedRevision");
    expect(publish?.inputSchema.required).toContain("publicUrlEnabled");
    expect(publish?.inputSchema.required).toContain("expectedPublication");
    expect(publish?.inputSchema.properties).not.toHaveProperty("document");
  });

  it("rejects missing bearer tokens even when context props contain a principal", async () => {
    const { bindings, handler, unwrapToken } = setup();
    const request = mcpRequest("tools/list");
    request.headers.delete("authorization");
    const response = await handler.fetch(request as never, bindings, executionContext() as never);
    expect(response.status).toBe(401);
    expect(unwrapToken).not.toHaveBeenCalled();
  });

  it("rejects a revoked token", async () => {
    const { request, unwrapToken } = setup();
    unwrapToken.mockResolvedValue(null);
    expect((await request("tools/list")).status).toBe(401);
  });

  it("rejects deleted accounts and pending deletions before media writes", async () => {
    const { accountIsActive, bucket, recordUsage, request } = setup();
    accountIsActive.mockResolvedValue(false);
    const response = await request("tools/call", {
      name: "upload_cv_image",
      arguments: { base64: "UklGRgQAAABXRUJQ" },
    });
    expect(response.status).toBe(401);
    expect(bucket.put).not.toHaveBeenCalled();
    expect(recordUsage).not.toHaveBeenCalled();
  });

  it("enforces downscoped token permissions instead of the original grant props", async () => {
    const { bucket, request, unwrapToken } = setup([MCP_READ_SCOPE]);
    const result = await payload(
      await request("tools/call", {
        name: "upload_cv_image",
        arguments: { base64: "UklGRgQAAABXRUJQ" },
      }),
    );
    expect(unwrapToken).toHaveBeenCalledWith("test-token");
    expect(result.result.isError).toBe(true);
    expect(result.result.content[0].text).toContain(MCP_EDIT_SCOPE);
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it.each([
    ["unpublish_cv", {}, MCP_PUBLISH_SCOPE],
    ["remove_avatar", {}, MCP_MEDIA_DELETE_SCOPE],
    ["delete_account", { confirmation: "DELETE MY WORKING.CV ACCOUNT" }, MCP_ACCOUNT_DELETE_SCOPE],
  ])("does not let edit access execute %s", async (name, args, requiredScope) => {
    const { request } = setup([MCP_EDIT_SCOPE]);
    const result = await payload(await request("tools/call", { name, arguments: args }));
    expect(result.result.isError).toBe(true);
    expect(result.result.content[0].text).toContain(requiredScope);
  });

  it("allows matching edit permission and records the connection use", async () => {
    const { bindings, bucket, recordUsage, request } = setup([MCP_EDIT_SCOPE]);
    const result = await payload(
      await request("tools/call", {
        name: "upload_cv_image",
        arguments: { base64: "UklGRgQAAABXRUJQ" },
      }),
    );
    expect(result.result.isError).toBeUndefined();
    expect(bucket.put).toHaveBeenCalledOnce();
    expect(recordUsage).toHaveBeenCalledWith(bindings, "user-1", "grant-1");
  });

  it("rejects a token whose encrypted identity differs from its owner", async () => {
    const { request, unwrapToken } = setup();
    unwrapToken.mockResolvedValue({
      id: "token-1",
      grantId: "grant-1",
      createdAt: 1,
      expiresAt: 9999999999,
      grant: { clientId: "client-1", scope: [...MCP_SCOPES], props: { userId: "other-user" } },
      scope: MCP_SCOPES,
      userId: "user-1",
    });
    expect((await request("tools/list")).status).toBe(401);
  });
});
