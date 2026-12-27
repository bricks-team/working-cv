import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { resolveRequestLocale } from "../apps/server/src/platform/language-preference.ts";
import {
  renderOAuthConsentPage,
  renderOAuthErrorPage,
} from "../apps/server/src/oauth/consent-page.ts";
import { createMcpApiHandler } from "../apps/server/src/mcp/server.ts";
import {
  MCP_EDIT_SCOPE,
  MCP_MEDIA_DELETE_SCOPE,
  MCP_PUBLISH_SCOPE,
  MCP_ACCOUNT_DELETE_SCOPE,
  MCP_READ_SCOPE,
  resolveMcpConsentScopes,
} from "../apps/server/src/oauth/permissions.ts";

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
  for (const name of [
    "get_cv",
    "get_public_cv",
    "list_recent_cvs",
    "list_discoverable_cvs",
    "export_account",
    "get_cv_image",
    "search_companies",
    "search_schools",
  ]) {
    assert.equal(tools.find((tool) => tool.name === name)?.annotations?.readOnlyHint, true, name);
  }
  for (const name of [
    "delete_account",
    "publish_cv",
    "unpublish_cv",
    "change_username",
    "set_cv_discoverability",
    "rotate_cv_share_token",
    "remove_avatar",
    "remove_cv_image",
    "upload_avatar",
  ]) {
    const tool = tools.find((entry) => entry.name === name);
    assert.equal(tool?.annotations?.destructiveHint, true, name);
    assert.notEqual(tool?.annotations?.readOnlyHint, true, name);
  }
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
  const resumeId = crypto.randomUUID();
  const ownerTools = [
    ["get_cv", {}, MCP_READ_SCOPE],
    ["save_cv", { document: createEmptyCvDocument(), expectedRevision: 0 }, MCP_EDIT_SCOPE],
    [
      "publish_cv",
      { expectedRevision: 1, publicUrlEnabled: true, expectedPublication: null },
      MCP_PUBLISH_SCOPE,
    ],
  ];
  for (const [name] of ownerTools) assert.equal(contracts.get(name).additionalProperties, false);
  const dates = { analyticsFrom: "2026-01-01", analyticsTo: "2026-01-31" };
  await Promise.all(
    [
      ...ownerTools.map(([name, args]) => [name, { ...args, id: resumeId }]),
      ["get_cv", { analyticsFrom: dates.analyticsFrom }],
      ["get_cv", { analyticsTo: dates.analyticsTo }],
      ["get_cv", { ...dates, analyticsDays: 30 }],
      ["get_cv", { ...dates, analyticsHours: 24 }],
      ["get_cv", { analyticsDays: 30, analyticsHours: 24 }],
    ].map(async ([name, args]) => {
      const result = await request("tools/call", { name, arguments: args });
      assert.equal(result.isError, true);
      assert.match(result.content[0].text, /Input validation error/);
    }),
  );
  await Promise.all(
    [
      ...ownerTools,
      ...ownerTools.map(([name, args, scope]) => [name, { ...args, resumeId }, scope]),
      ["get_cv", dates, MCP_READ_SCOPE],
      ["get_cv", { analyticsDays: 7 }, MCP_READ_SCOPE],
      ["get_cv", { analyticsHours: 24 }, MCP_READ_SCOPE],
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
  const response = renderOAuthConsentPage({
    clientName: "<client>",
    email: '"viewer&<owner>"@example.test',
    locale: "ko",
    scopes: resolveMcpConsentScopes([MCP_EDIT_SCOPE, MCP_PUBLISH_SCOPE, MCP_ACCOUNT_DELETE_SCOPE]),
    redirectOrigin: "https://client.example.test",
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.ok(
    response.headers
      .get("content-security-policy")
      .includes("form-action 'self' https://client.example.test;"),
  );
  const consent = await response.text();
  assert.ok(consent.includes("&lt;client&gt;"));
  assert.ok(consent.includes("&quot;viewer&amp;&lt;owner&gt;&quot;@example.test"));
  assert.ok(consent.includes("승인하면 이동할 주소: <strong>https://client.example.test</strong>"));
  assert.ok(consent.includes('name="decision" value="approve">접근 허용'));
  assert.ok(consent.includes('name="decision" value="deny">거절'));
  assert.ok(!consent.includes(MCP_READ_SCOPE));
  assert.ok(!consent.includes(MCP_MEDIA_DELETE_SCOPE));
  assert.ok(!consent.includes(`name="scope" value="${MCP_EDIT_SCOPE}"`));
  for (const scope of [MCP_PUBLISH_SCOPE, MCP_ACCOUNT_DELETE_SCOPE]) {
    assert.ok(consent.includes(`name="scope" value="${scope}"`));
  }
  assert.doesNotMatch(consent, /<input\b[^>]*\bchecked\b/);
});

await test("authorization-language", async () => {
  for (const [preference, cookie, languages, expected] of [
    ["ko", "PARAGLIDE_LOCALE=ja", "en-US", "ko"],
    ["auto", "PARAGLIDE_LOCALE=ja", "fr, ko-KR;q=0.4, zh-TW;q=0.8", "zh-Hant"],
    [undefined, "other=1; PARAGLIDE_LOCALE=zh-Hans", "ja", "zh-Hans"],
    [undefined, "WORKING_CV_LANGUAGE_PREFERENCE=ko", "ja", "ko"],
    ["invalid", "PARAGLIDE_LOCALE=invalid", "de, ja-JP", "ja"],
    ["auto", "", "en;q=0, ko-KR", "ko"],
    ["auto", "", "zh, en", "zh-Hans"],
    ["auto", "", "zh-Hans-CN", "zh-Hans"],
    ["auto", "", "zh-Hant", "zh-Hant"],
    ["auto", "", "ZH-hk", "zh-Hant"],
    [undefined, "", "zh-MO", "zh-Hant"],
    [undefined, "", "fr, ja;q=0, *", "en"],
    [undefined, "", "", "en"],
  ]) {
    assert.equal(
      resolveRequestLocale(new Headers({ cookie, "accept-language": languages }), preference),
      expected,
    );
  }

  await Promise.all(
    [
      ["en", "Required", "Optional", "Return to the app", "select at least one permission"],
      ["ko", "필수", "선택", "앱으로 돌아가", "권한을 하나 이상 선택"],
      ["ja", "必須", "任意", "アプリに戻り", "権限を1つ以上選択"],
      ["zh-Hans", "必选", "可选", "请返回请求访问的应用", "至少选择一项权限"],
      ["zh-Hant", "必選", "選用", "請返回要求存取的應用程式", "至少選取一項權限"],
    ].flatMap(([locale, required, optional, retry, select]) => {
      const panel = JSON.parse(
        readFileSync(new URL(`../apps/web/messages/${locale}.json`, import.meta.url), "utf8"),
      );
      const permissions = [
        [MCP_READ_SCOPE, panel.mcp_read_permission, false],
        [MCP_EDIT_SCOPE, panel.mcp_edit_permission, false],
        [MCP_PUBLISH_SCOPE, panel.mcp_publish_permission, true],
        [MCP_MEDIA_DELETE_SCOPE, panel.mcp_media_delete_permission, true],
        [MCP_ACCOUNT_DELETE_SCOPE, panel.mcp_account_delete_permission, true],
      ].map(async ([scope, description, isOptional]) => {
        const consent = await renderOAuthConsentPage({
          clientName: "Example Editor",
          email: "viewer@example.test",
          locale,
          scopes: resolveMcpConsentScopes([scope]),
          redirectOrigin: "https://client.example.test",
        }).text();
        assert.ok(consent.includes(`<html lang="${locale}">`));
        assert.ok(consent.includes(description), `${locale}: ${scope}`);
        assert.ok(consent.includes(`<code>${scope}</code>`));
        assert.ok(consent.includes(`(${isOptional ? optional : required})`));
        assert.equal(consent.includes(`name="scope" value="${scope}"`), isOptional);
      });
      const errors = ["invalidRequest", "unknownClient", "noPermissions"].map(async (reason) => {
        const error = renderOAuthErrorPage(locale, reason);
        assert.equal(error.status, 400);
        const body = await error.text();
        assert.ok(body.includes(`<html lang="${locale}">`));
        assert.ok(body.includes(reason === "noPermissions" ? select : retry));
        assert.doesNotMatch(body, /client_id|redirect_uri|invalid_request|Unknown OAuth client/);
      });
      return [...permissions, ...errors];
    }),
  );
});

await test("OAuth consent distinguishes omitted and explicit scopes", async () => {
  const elevatedScopes = [MCP_PUBLISH_SCOPE, MCP_MEDIA_DELETE_SCOPE, MCP_ACCOUNT_DELETE_SCOPE];
  const consent = await renderOAuthConsentPage({
    clientName: "Example Editor",
    email: "viewer@example.test",
    locale: "en",
    scopes: resolveMcpConsentScopes([]),
    redirectOrigin: "https://client.example.test",
  }).text();
  assert.ok(consent.includes(`name="scope" value="${MCP_EDIT_SCOPE}" checked`));
  assert.ok(consent.includes(`<code>${MCP_READ_SCOPE}</code>`));
  assert.ok(!consent.includes(`name="scope" value="${MCP_READ_SCOPE}"`));
  for (const scope of elevatedScopes) {
    assert.ok(!consent.includes(scope), scope);
  }

  for (const [requested, selected, approved] of [
    [[], [], [MCP_READ_SCOPE]],
    [[], [MCP_EDIT_SCOPE], [MCP_READ_SCOPE, MCP_EDIT_SCOPE]],
    [[], elevatedScopes, [MCP_READ_SCOPE]],
    [["unknown"], [MCP_READ_SCOPE, MCP_EDIT_SCOPE], []],
    [[MCP_EDIT_SCOPE], [], [MCP_EDIT_SCOPE]],
    [[MCP_READ_SCOPE, ...elevatedScopes], [], [MCP_READ_SCOPE]],
    [
      [MCP_READ_SCOPE, "unknown", ...elevatedScopes],
      ["unknown", MCP_EDIT_SCOPE, ...elevatedScopes],
      [MCP_READ_SCOPE, ...elevatedScopes],
    ],
  ]) {
    assert.deepEqual(
      resolveMcpConsentScopes(requested, selected).map(({ scope }) => scope),
      approved,
    );
  }
});
