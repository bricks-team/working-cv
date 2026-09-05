import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";

const serverUrl = `http://localhost:${process.env.E2E_SERVER_PORT ?? "8787"}`;
const redirectUri = "http://127.0.0.1:43123/callback";
const verifier = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~abcdefgh";

function challenge() {
  return createHash("sha256").update(verifier).digest("base64url");
}

function eventData(body: string) {
  const serialized = body
    .split("\n")
    .find((line) => line.startsWith("data: "))
    ?.slice(6);
  if (!serialized) throw new Error("MCP response did not contain an SSE data event");
  return JSON.parse(serialized) as {
    result?: { content?: Array<{ text?: string }>; tools?: Array<{ name: string }> };
  };
}

test("authenticates and updates the CV through remote MCP", async ({ request }) => {
  const registrationResponse = await request.post(`${serverUrl}/oauth/register`, {
    data: {
      client_name: "working.cv Playwright",
      grant_types: ["authorization_code", "refresh_token"],
      redirect_uris: [redirectUri],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
  });
  expect(registrationResponse.status()).toBe(201);
  const registration = (await registrationResponse.json()) as { client_id: string };

  const authorizeUrl = new URL("/oauth/authorize", serverUrl);
  authorizeUrl.search = new URLSearchParams({
    client_id: registration.client_id,
    code_challenge: challenge(),
    code_challenge_method: "S256",
    redirect_uri: redirectUri,
    resource: `${serverUrl}/mcp`,
    response_type: "code",
    scope: "working-cv:read working-cv:write",
    state: "playwright-state",
  }).toString();

  const consentResponse = await request.get(authorizeUrl.toString());
  expect(consentResponse.status()).toBe(200);
  expect(await consentResponse.text()).toContain(
    "Allow working.cv Playwright to access working.cv?",
  );

  const approvalResponse = await request.post(authorizeUrl.toString(), {
    form: { decision: "approve" },
    headers: { origin: serverUrl },
    maxRedirects: 0,
  });
  expect(approvalResponse.status()).toBe(302);
  const location = approvalResponse.headers().location;
  expect(location).toBeDefined();
  if (!location) throw new Error("OAuth approval did not return a callback URL");
  const callback = new URL(location);
  expect(callback.searchParams.get("state")).toBe("playwright-state");
  expect(callback.searchParams.get("iss")).toBe(serverUrl);

  const tokenResponse = await request.post(`${serverUrl}/oauth/token`, {
    form: {
      client_id: registration.client_id,
      code: callback.searchParams.get("code") ?? "",
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      resource: `${serverUrl}/mcp`,
    },
  });
  expect(tokenResponse.status()).toBe(200);
  const token = (await tokenResponse.json()) as { access_token: string; scope: string };
  expect(token.scope).toBe("working-cv:read working-cv:write");

  const headers = {
    accept: "application/json, text/event-stream",
    authorization: `Bearer ${token.access_token}`,
    "content-type": "application/json",
  };
  const toolsResponse = await request.post(`${serverUrl}/mcp`, {
    data: { id: 1, jsonrpc: "2.0", method: "tools/list" },
    headers,
  });
  expect(toolsResponse.status()).toBe(200);
  expect(eventData(await toolsResponse.text()).result?.tools?.map(({ name }) => name)).toContain(
    "publish_cv",
  );

  const updateResponse = await request.post(`${serverUrl}/mcp`, {
    data: {
      id: 2,
      jsonrpc: "2.0",
      method: "tools/call",
      params: { arguments: { locale: "ko" }, name: "set_preferred_locale" },
    },
    headers,
  });
  const updateText = eventData(await updateResponse.text()).result?.content?.[0]?.text ?? "";
  expect(JSON.parse(updateText)).toEqual({ setPreferredLocale: { locale: "ko" } });

  const resetResponse = await request.post(`${serverUrl}/mcp`, {
    data: {
      id: 3,
      jsonrpc: "2.0",
      method: "tools/call",
      params: { arguments: { locale: "auto" }, name: "set_preferred_locale" },
    },
    headers,
  });
  expect(resetResponse.status()).toBe(200);
  const resetText = eventData(await resetResponse.text()).result?.content?.[0]?.text ?? "";
  expect(JSON.parse(resetText)).toEqual({ setPreferredLocale: { locale: "auto" } });
});

test("opens MCP connection guidance from the account menu", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/dashboard");

  const navigation = page.getByRole("navigation", { name: "CV content" });
  await navigation.getByRole("button", { name: "e2e-user" }).click();
  await page.getByRole("menuitem", { name: "MCP connections" }).click();

  await expect(page).toHaveURL("/mcp");
  await expect(page.getByRole("heading", { name: "MCP connections", level: 2 })).toBeVisible();
  await expect(page.getByText("working-cv:read", { exact: true })).toBeVisible();
  await expect(page.getByText("working-cv:write", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Copy" }).first().click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "codex mcp add working-cv",
  );
});
