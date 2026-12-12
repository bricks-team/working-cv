import assert from "node:assert/strict";
import { test } from "node:test";
import {
  renderOAuthConsentPage,
  renderOAuthErrorPage,
} from "../apps/server/src/oauth-consent-page.ts";
import { createMcpApiHandler } from "../apps/server/src/mcp.ts";
import {
  MCP_EDIT_SCOPE,
  MCP_MEDIA_DELETE_SCOPE,
  MCP_PUBLISH_SCOPE,
  MCP_ACCOUNT_DELETE_SCOPE,
} from "../apps/server/src/oauth-permissions.ts";

await test("client-contract", async () => {
  const handler = createMcpApiHandler({
    accountIsActive: async () => true,
    recordUsage: async () => {},
  });
  const request = async (method, params) => {
    const response = await handler.fetch(
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          accept: "application/json, text/event-stream",
          authorization: "Bearer synthetic",
          "content-type": "application/json",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      }),
      {
        OAUTH_PROVIDER: {
          unwrapToken: async () => ({
            userId: "alice",
            scope: [],
            grant: { props: { userId: "alice" } },
          }),
        },
      },
      { waitUntil() {} },
    );
    assert.equal(response.status, 200);
    const body = await response.text();
    return JSON.parse(body.match(/^data: (?<message>.+)$/m)?.groups.message ?? body).result;
  };
  const { tools } = await request("tools/list", {});
  const contracts = new Map(tools.map(({ name, inputSchema }) => [name, inputSchema]));
  for (const name of ["save_cv", "publish_cv"]) {
    const contract = contracts.get(name);
    assert.ok(contract.required.includes("expectedRevision"));
    assert.equal(contract.properties.expectedRevision.minimum, name === "save_cv" ? 0 : 1);
  }
  const publish = contracts.get("publish_cv");
  assert.ok(publish.required.includes("expectedPublication"));
  assert.ok(publish.required.includes("publicUrlEnabled"));
  assert.equal(publish.properties.document, undefined);
  assert.equal(
    contracts.get("delete_account").properties.confirmation.const,
    "DELETE MY WORKING.CV ACCOUNT",
  );
  await Promise.all(
    [
      ["set_preferred_locale", { locale: "ko" }, MCP_EDIT_SCOPE],
      ["unpublish_cv", {}, MCP_PUBLISH_SCOPE],
      ["remove_avatar", {}, MCP_MEDIA_DELETE_SCOPE],
      [
        "delete_account",
        { confirmation: "DELETE MY WORKING.CV ACCOUNT" },
        MCP_ACCOUNT_DELETE_SCOPE,
      ],
    ].map(async ([name, args, scope]) => {
      const result = await request("tools/call", { name, arguments: args });
      assert.equal(result.isError, true);
      assert.ok(
        result.content.some(({ text }) => text.includes(scope)),
        name,
      );
    }),
  );
});

await test("authorization-decisions", async () => {
  const consent = await renderOAuthConsentPage({
    clientName: "<client>",
    email: "viewer@example.test",
    scopes: [MCP_EDIT_SCOPE, MCP_PUBLISH_SCOPE, MCP_ACCOUNT_DELETE_SCOPE],
    redirectOrigin: "https://client.example.test",
  }).text();
  assert.ok(consent.includes("&lt;client&gt;"));
  for (const decision of ["approve", "deny"]) {
    assert.ok(consent.includes(`name="decision" value="${decision}"`));
  }
  for (const scope of [MCP_PUBLISH_SCOPE, MCP_ACCOUNT_DELETE_SCOPE]) {
    assert.ok(consent.includes(`name="scope" value="${scope}"`));
  }
  assert.doesNotMatch(consent, /<input\b[^>]*\bchecked\b/);
  const error = renderOAuthErrorPage("Missing <client_id>");
  assert.equal(error.status, 400);
  const body = await error.text();
  assert.ok(body.includes("Missing &lt;client_id&gt;"));
  assert.match(body, /return to the app/i);
});
