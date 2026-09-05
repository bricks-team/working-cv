import { describe, expect, it } from "vitest";
import { mcpApiHandler, MCP_READ_SCOPE, MCP_WRITE_SCOPE } from "./mcp";

function executionContext(props?: { scopes: string[]; userId: string }) {
  return {
    abort: () => undefined,
    acceptWebSocket: () => undefined,
    exports: {},
    passThroughOnException: () => undefined,
    props,
    waitUntil: () => undefined,
  };
}

function mcpRequest(method: string) {
  return new Request("https://api.working.cv/mcp", {
    body: JSON.stringify({ id: 1, jsonrpc: "2.0", method }),
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    method: "POST",
  });
}

describe("MCP handler", () => {
  it("rejects requests without an OAuth principal", async () => {
    const response = await mcpApiHandler.fetch(
      mcpRequest("tools/list") as never,
      {},
      executionContext() as never,
    );

    expect(response.status).toBe(401);
  });

  it("publishes the complete CV management tool surface", async () => {
    const response = await mcpApiHandler.fetch(
      mcpRequest("tools/list") as never,
      {},
      executionContext({ scopes: [MCP_READ_SCOPE, MCP_WRITE_SCOPE], userId: "user-1" }) as never,
    );
    const body = await response.text();
    const serialized = response.headers.get("content-type")?.includes("text/event-stream")
      ? body
          .split("\n")
          .find((line) => line.startsWith("data: "))
          ?.slice(6)
      : body;
    const payload = JSON.parse(serialized ?? "null") as {
      result: { tools: Array<{ name: string }> };
    };

    expect(payload.result.tools.map(({ name }) => name)).toEqual([
      "get_cv",
      "get_public_cv",
      "list_discoverable_cvs",
      "list_recent_cvs",
      "save_cv",
      "publish_cv",
      "unpublish_cv",
      "set_cv_discoverability",
      "change_username",
      "set_preferred_locale",
      "rotate_cv_share_token",
      "export_account",
      "upload_avatar",
      "remove_avatar",
      "upload_cv_image",
      "get_cv_image",
      "remove_cv_image",
      "delete_account",
      "search_companies",
      "search_schools",
    ]);
  });
});
