import { createHash } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "./fixtures";
import { makeSignature } from "better-auth/crypto";
import {
  createEmptyCvDocument,
  createPublicCvDocument,
  parseCvDocument,
} from "@working-cv/cv-document";

const serverUrl = `http://localhost:${process.env.E2E_SERVER_PORT ?? "8787"}`;
const redirectUri = "http://127.0.0.1:43123/callback";
const verifier = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~abcdefgh";
const scopes =
  "working-cv:read working-cv:edit working-cv:publish working-cv:media-delete working-cv:account-delete";
const pngBase64 = "iVBORw0KGgoA";
const webpBase64 = "UklGRgQAAABXRUJQ";
const toolNames = [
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
] as const;

interface McpEnvelope {
  error?: { message?: string };
  result?: {
    content?: Array<{ text?: string }>;
    isError?: boolean;
    tools?: Array<{ name: string }>;
  };
}

interface McpToken {
  access_token: string;
  refresh_token: string;
  scope: string;
}

interface CvState {
  viewer: {
    avatarUrl: string | null;
    document: { payload: string; revision: number; version: number } | null;
    preferredLocale: string;
    publicSnapshot: {
      discoverable: boolean;
      payload: string;
      publicUrlEnabled: boolean;
      version: number;
    } | null;
    shareToken: string | null;
    username: string;
    viewStats: {
      days: unknown[];
      hours: unknown[];
      totalViews: number;
      windowUniques: number;
    };
  };
}

interface AccountExport {
  account: {
    image: string | null;
    preferredLocale: string;
    username: string;
  };
  cvDocument: { payload: Record<string, unknown> } | null;
  format: string;
  publicCv: {
    discoverable: boolean;
    displayName: string | null;
    headline: string | null;
    location: string | null;
    payload: Record<string, unknown>;
  } | null;
  version: number;
}

let requestId = 1;

function challenge() {
  return createHash("sha256").update(verifier).digest("base64url");
}

function eventData(body: string): McpEnvelope {
  const serialized = body
    .split("\n")
    .find((line) => line.startsWith("data: "))
    ?.slice(6);
  if (!serialized) throw new Error("MCP response did not contain an SSE data event");
  return JSON.parse(serialized) as McpEnvelope;
}

function authorizationHeaders(accessToken: string) {
  return {
    accept: "application/json, text/event-stream",
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json",
  };
}

async function sendMcp(
  request: APIRequestContext,
  accessToken: string,
  method: string,
  params?: Record<string, unknown>,
) {
  const response = await request.post(`${serverUrl}/mcp`, {
    data: { id: requestId++, jsonrpc: "2.0", method, params },
    headers: authorizationHeaders(accessToken),
  });
  expect(response.status()).toBe(200);
  return eventData(await response.text());
}

async function callTool<T>(
  request: APIRequestContext,
  accessToken: string,
  name: string,
  args: Record<string, unknown> = {},
) {
  const envelope = await sendMcp(request, accessToken, "tools/call", {
    arguments: args,
    name,
  });
  expect(envelope.error).toBeUndefined();
  expect(envelope.result?.isError).not.toBe(true);
  const text = envelope.result?.content?.[0]?.text;
  expect(text).toBeDefined();
  return JSON.parse(text ?? "null") as T;
}

async function authorizeMcp(
  page: Page,
  verifyConsent = false,
  tokenScope = scopes,
  selectedScopes = scopes.split(" ").slice(2),
) {
  const registrationResponse = await page.request.post(`${serverUrl}/oauth/register`, {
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
    scope: scopes,
    state: "playwright-state",
  }).toString();

  await page.goto(authorizeUrl.toString());
  if (verifyConsent) {
    await expect(
      page.getByRole("heading", { name: "Connect working.cv Playwright?" }),
    ).toBeVisible();
    await expect(page.locator(".brand img")).toHaveAttribute(
      "src",
      "https://www.working.cv/working-cv-wordmark.svg",
    );
    await expect(page.locator(".brand img")).toHaveAttribute("alt", "working.cv");
    await expect(page.getByText("Read your working.cv data")).toBeVisible();
    await expect(page.getByText("Edit your private CV")).toBeVisible();
    await expect(page.getByText("Manage publication and sharing")).toBeVisible();
    await expect(page.getByText("Delete your images")).toBeVisible();
    await expect(page.getByText("Permanently delete your account")).toBeVisible();
    await Promise.all(
      scopes
        .split(" ")
        .slice(2)
        .map((scope) =>
          expect(page.locator(`input[name="scope"][value="${scope}"]`)).not.toBeChecked(),
        ),
    );
    await expect(page.getByRole("button", { name: "Deny" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Allow access" })).toBeVisible();
  }

  const approvalResponse = await page.request.post(authorizeUrl.toString(), {
    data: new URLSearchParams([
      ["decision", "approve"],
      ...selectedScopes.map((scope): [string, string] => ["scope", scope]),
    ]).toString(),
    headers: { "content-type": "application/x-www-form-urlencoded", origin: serverUrl },
    maxRedirects: 0,
  });
  expect(approvalResponse.status()).toBe(302);
  const location = approvalResponse.headers().location;
  expect(location).toBeDefined();
  if (!location) throw new Error("OAuth approval did not return a callback URL");
  const callback = new URL(location);
  expect(callback.searchParams.get("state")).toBe("playwright-state");
  expect(callback.searchParams.get("iss")).toBe(serverUrl);

  const tokenResponse = await page.request.post(`${serverUrl}/oauth/token`, {
    form: {
      client_id: registration.client_id,
      code: callback.searchParams.get("code") ?? "",
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      resource: `${serverUrl}/mcp`,
      scope: tokenScope,
    },
  });
  expect(tokenResponse.status()).toBe(200);
  const token = (await tokenResponse.json()) as McpToken;
  expect(token.scope).toBe(tokenScope);
  expect(token.refresh_token).toBeTruthy();
  return { clientId: registration.client_id, token };
}

async function refreshMcpToken(request: APIRequestContext, clientId: string, refreshToken: string) {
  const response = await request.post(`${serverUrl}/oauth/token`, {
    form: {
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      resource: `${serverUrl}/mcp`,
    },
  });
  expect(response.status()).toBe(200);
  const token = (await response.json()) as McpToken;
  expect(token.access_token).toBeTruthy();
  expect(token.scope).toBe(scopes);
  return token;
}

function revision(document: Record<string, unknown>, value: string) {
  const parsed = parseCvDocument(document);
  return { ...parsed, profile: { ...parsed.profile, bio: value } };
}

async function saveDocument(
  request: APIRequestContext,
  accessToken: string,
  document: Record<string, unknown>,
) {
  const current = await callTool<CvState>(request, accessToken, "get_cv");
  await callTool(request, accessToken, "save_cv", {
    document,
    expectedRevision: current.viewer.document?.revision ?? 0,
  });
}

async function publishDocument(
  request: APIRequestContext,
  accessToken: string,
  document: Record<string, unknown>,
  publicUrlEnabled: boolean,
) {
  await saveDocument(request, accessToken, document);
  const current = await callTool<CvState>(request, accessToken, "get_cv");
  await callTool(request, accessToken, "publish_cv", {
    expectedRevision: current.viewer.document?.revision,
    expectedPublication:
      current.viewer.publicSnapshot && current.viewer.shareToken
        ? {
            shareToken: current.viewer.shareToken,
            publicUrlEnabled: current.viewer.publicSnapshot.publicUrlEnabled,
          }
        : null,
    publicUrlEnabled,
  });
}

function parsedPayload(payload: string) {
  return JSON.parse(payload) as Record<string, unknown>;
}

async function saveAndExpectRevision(
  request: APIRequestContext,
  accessToken: string,
  document: Record<string, unknown>,
  value: string,
) {
  await saveDocument(request, accessToken, revision(document, value));
  const edited = await callTool<CvState>(request, accessToken, "get_cv");
  expect(parsedPayload(edited.viewer.document?.payload ?? "{}")).toMatchObject({
    profile: { bio: value },
  });
}

async function setLocale(request: APIRequestContext, accessToken: string, locale: string) {
  const updated = await callTool<{ setPreferredLocale: { locale: string } }>(
    request,
    accessToken,
    "set_preferred_locale",
    { locale },
  );
  expect(updated.setPreferredLocale.locale).toBe(locale);
}

test("authenticates and exercises every reversible MCP tool", async ({ page }) => {
  const { clientId, token: initialToken } = await authorizeMcp(page, true);
  let accessToken = initialToken.access_token;

  const tools = await sendMcp(page.request, accessToken, "tools/list");
  expect(tools.error).toBeUndefined();
  expect(tools.result?.tools?.map(({ name }) => name)).toEqual(toolNames);

  const initialCv = await callTool<CvState>(page.request, accessToken, "get_cv", {
    analyticsDays: 7,
    analyticsHours: 24,
  });
  expect(initialCv.viewer).toMatchObject({ avatarUrl: null, username: "e2e-user" });
  expect(initialCv.viewer.viewStats).toMatchObject({
    days: expect.any(Array),
    hours: expect.any(Array),
    totalViews: expect.any(Number),
    windowUniques: expect.any(Number),
  });

  const initialExport = await callTool<AccountExport>(page.request, accessToken, "export_account");
  expect(initialExport).toMatchObject({ format: "working-cv-account-export", version: 2 });
  expect(initialExport.account.image).toBeNull();

  const rollbackDocument = initialExport.cvDocument?.payload ?? {
    certificationOrder: [],
    certifications: [],
    educationOrder: [],
    educations: [],
    positionOrder: [],
    positions: [],
    profile: { displayName: "MCP rollback baseline" },
    projectOrder: [],
    projects: [],
  };
  await saveDocument(page.request, accessToken, rollbackDocument);

  await saveAndExpectRevision(page.request, accessToken, rollbackDocument, "first edit");
  await saveAndExpectRevision(page.request, accessToken, rollbackDocument, "second edit");
  await saveDocument(page.request, accessToken, rollbackDocument);
  const rolledBack = await callTool<CvState>(page.request, accessToken, "get_cv");
  expect(parsedPayload(rolledBack.viewer.document?.payload ?? "{}")).toEqual(rollbackDocument);

  await setLocale(page.request, accessToken, "ko");
  await setLocale(page.request, accessToken, "ja");
  await setLocale(page.request, accessToken, initialCv.viewer.preferredLocale);

  const temporaryUsername = "mcp-e2e-user";
  const changedUsername = await callTool<{ changeUsername: { username: string } }>(
    page.request,
    accessToken,
    "change_username",
    { username: temporaryUsername },
  );
  expect(changedUsername.changeUsername.username).toBe(temporaryUsername);

  const publishedFirst = revision(rollbackDocument, "published first");
  await publishDocument(page.request, accessToken, publishedFirst, true);
  const byUsername = await callTool<{
    cvByUsername: { id: string; publicSnapshot: { payload: string } };
  }>(page.request, accessToken, "get_public_cv", { username: temporaryUsername });
  expect(parsedPayload(byUsername.cvByUsername.publicSnapshot.payload)).toEqual(
    createPublicCvDocument(publishedFirst),
  );

  const publishedSecond = revision(rollbackDocument, "published second");
  await publishDocument(page.request, accessToken, publishedSecond, true);
  const secondRead = await callTool<{
    cvByUsername: { publicSnapshot: { payload: string } };
  }>(page.request, accessToken, "get_public_cv", { username: temporaryUsername });
  expect(parsedPayload(secondRead.cvByUsername.publicSnapshot.payload)).toEqual(
    createPublicCvDocument(publishedSecond),
  );

  await publishDocument(page.request, accessToken, rollbackDocument, true);
  const publicRollback = await callTool<{
    cvByUsername: { publicSnapshot: { payload: string } };
  }>(page.request, accessToken, "get_public_cv", { username: temporaryUsername });
  expect(parsedPayload(publicRollback.cvByUsername.publicSnapshot.payload)).toEqual(
    createPublicCvDocument(parseCvDocument(rollbackDocument)),
  );

  const discoverable = await callTool<{
    setCvDiscoverability: { publicSnapshot: { discoverable: boolean } };
  }>(page.request, accessToken, "set_cv_discoverability", { discoverable: true });
  expect(discoverable.setCvDiscoverability.publicSnapshot.discoverable).toBe(true);

  const directory = await callTool<{
    discoverableCvs: { items: Array<{ username: string }>; nextCursor: string | null };
  }>(page.request, accessToken, "list_discoverable_cvs", { limit: 24 });
  expect(directory.discoverableCvs.items).toContainEqual(
    expect.objectContaining({ username: temporaryUsername }),
  );
  const recent = await callTool<{ recentCvs: Array<{ username: string }> }>(
    page.request,
    accessToken,
    "list_recent_cvs",
    { limit: 15 },
  );
  expect(recent.recentCvs).toContainEqual(expect.objectContaining({ username: temporaryUsername }));

  const beforeRotation = await callTool<CvState>(page.request, accessToken, "get_cv");
  expect(beforeRotation.viewer.shareToken).toBeTruthy();
  const rotated = await callTool<{ rotateCvShareToken: { shareToken: string } }>(
    page.request,
    accessToken,
    "rotate_cv_share_token",
  );
  expect(rotated.rotateCvShareToken.shareToken).not.toBe(beforeRotation.viewer.shareToken);
  const oldShareLink = await callTool<{ cvByShareToken: null }>(
    page.request,
    accessToken,
    "get_public_cv",
    { shareToken: beforeRotation.viewer.shareToken },
  );
  expect(oldShareLink.cvByShareToken).toBeNull();
  const newShareLink = await callTool<{ cvByShareToken: { id: string } }>(
    page.request,
    accessToken,
    "get_public_cv",
    { shareToken: rotated.rotateCvShareToken.shareToken },
  );
  expect(newShareLink.cvByShareToken.id).toBe(byUsername.cvByUsername.id);

  const hidden = await callTool<{
    setCvDiscoverability: { publicSnapshot: { discoverable: boolean } };
  }>(page.request, accessToken, "set_cv_discoverability", { discoverable: false });
  expect(hidden.setCvDiscoverability.publicSnapshot.discoverable).toBe(false);

  const companies = await callTool<{ companies: Array<{ id: string }> }>(
    page.request,
    accessToken,
    "search_companies",
    { locale: "en", search: "Canva" },
  );
  expect(companies.companies).toContainEqual(expect.objectContaining({ id: "canva" }));
  const schools = await callTool<{ schools: Array<{ id: string }> }>(
    page.request,
    accessToken,
    "search_schools",
    { locale: "en", search: "Oxford" },
  );
  expect(schools.schools).toContainEqual(expect.objectContaining({ id: "university-of-oxford" }));

  const uploadedAvatar = await callTool<{ url: string }>(
    page.request,
    accessToken,
    "upload_avatar",
    { base64: pngBase64, contentType: "image/png" },
  );
  expect(uploadedAvatar.url).toContain("/avatars/e2e-user?v=");
  const withAvatar = await callTool<CvState>(page.request, accessToken, "get_cv");
  expect(withAvatar.viewer.avatarUrl).toBe(uploadedAvatar.url);
  expect(await callTool(page.request, accessToken, "remove_avatar")).toEqual({ removed: true });
  const withoutAvatar = await callTool<CvState>(page.request, accessToken, "get_cv");
  expect(withoutAvatar.viewer.avatarUrl).toBeNull();

  const uploadedImage = await callTool<{ id: string }>(
    page.request,
    accessToken,
    "upload_cv_image",
    { base64: webpBase64 },
  );
  expect(uploadedImage.id).toMatch(/^[0-9a-f-]{36}$/);
  const downloadedImage = await callTool<{ base64: string; contentType: string }>(
    page.request,
    accessToken,
    "get_cv_image",
    { imageId: uploadedImage.id },
  );
  expect(downloadedImage).toEqual({ base64: webpBase64, contentType: "image/webp" });
  expect(
    await callTool(page.request, accessToken, "remove_cv_image", { imageId: uploadedImage.id }),
  ).toEqual({ removed: true });
  const removedImage = await sendMcp(page.request, accessToken, "tools/call", {
    arguments: { imageId: uploadedImage.id },
    name: "get_cv_image",
  });
  expect(removedImage.result).toMatchObject({ isError: true });
  expect(removedImage.result?.content?.[0]?.text).toContain("Not Found");

  const refreshedToken = await refreshMcpToken(page.request, clientId, initialToken.refresh_token);
  accessToken = refreshedToken.access_token;
  const refreshedRead = await callTool<CvState>(page.request, accessToken, "get_cv");
  expect(refreshedRead.viewer.username).toBe(temporaryUsername);

  await callTool(page.request, accessToken, "unpublish_cv");
  expect(
    (await callTool<CvState>(page.request, accessToken, "get_cv")).viewer.publicSnapshot,
  ).toBeNull();
  if (initialExport.publicCv && initialCv.viewer.publicSnapshot) {
    await publishDocument(
      page.request,
      accessToken,
      initialExport.publicCv.payload,
      initialCv.viewer.publicSnapshot.publicUrlEnabled,
    );
    await callTool(page.request, accessToken, "set_cv_discoverability", {
      discoverable: initialExport.publicCv.discoverable,
    });
  }
  await callTool(page.request, accessToken, "change_username", {
    username: initialCv.viewer.username,
  });
  await callTool(page.request, accessToken, "set_preferred_locale", {
    locale: initialCv.viewer.preferredLocale,
  });
  await saveDocument(page.request, accessToken, rollbackDocument);

  const restored = await callTool<CvState>(page.request, accessToken, "get_cv");
  expect(restored.viewer).toMatchObject({
    avatarUrl: null,
    preferredLocale: initialCv.viewer.preferredLocale,
    username: initialCv.viewer.username,
  });
  expect(parsedPayload(restored.viewer.document?.payload ?? "{}")).toEqual(rollbackDocument);
  expect(restored.viewer.publicSnapshot).toEqual(initialCv.viewer.publicSnapshot);
});

test("requires confirmation and deletes an isolated account through MCP", async ({ browser }) => {
  const sessionToken = "working-cv-mcp-delete-session";
  const signature = await makeSignature(sessionToken, "working-cv-e2e-secret-with-32-characters");
  const context = await browser.newContext({
    storageState: {
      cookies: [
        {
          domain: "localhost",
          expires: 4_102_444_800,
          httpOnly: true,
          name: "better-auth.session_token",
          path: "/",
          sameSite: "Lax",
          secure: false,
          value: `${sessionToken}.${signature}`,
        },
      ],
      origins: [],
    },
  });
  const page = await context.newPage();
  const { token } = await authorizeMcp(page);

  const beforeDeletion = await callTool<CvState>(page.request, token.access_token, "get_cv");
  expect(beforeDeletion.viewer.username).toBe("mcp-delete-user");
  await saveDocument(page.request, token.access_token, {
    ...createEmptyCvDocument(),
    profile: { displayName: "Delete through MCP" },
  });

  const refused = await sendMcp(page.request, token.access_token, "tools/call", {
    arguments: { confirmation: "DELETE" },
    name: "delete_account",
  });
  expect(Boolean(refused.error) || refused.result?.isError === true).toBe(true);
  expect(
    (await callTool<CvState>(page.request, token.access_token, "get_cv")).viewer.username,
  ).toBe("mcp-delete-user");

  expect(
    await callTool(page.request, token.access_token, "delete_account", {
      confirmation: "DELETE MY WORKING.CV ACCOUNT",
    }),
  ).toEqual({ status: "deleted" });

  const revoked = await page.request.post(`${serverUrl}/mcp`, {
    data: { id: requestId++, jsonrpc: "2.0", method: "tools/list" },
    headers: authorizationHeaders(token.access_token),
  });
  expect(revoked.status()).toBe(401);
  const session = await page.request.get(`${serverUrl}/api/auth/get-session`);
  expect(await session.json()).toBeNull();
  await context.close();
});

test("restricts a downscoped OAuth token to reading", async ({ page }) => {
  const { token } = await authorizeMcp(page, false, "working-cv:read");
  const current = await callTool<CvState>(page.request, token.access_token, "get_cv");
  expect(current.viewer.username).toBe("e2e-user");
  const denied = await sendMcp(page.request, token.access_token, "tools/call", {
    name: "upload_cv_image",
    arguments: { base64: webpBase64 },
  });
  expect(denied.result?.isError).toBe(true);
  expect(denied.result?.content?.[0]?.text).toContain("working-cv:edit");
});

test("does not grant privileged permissions without explicit selection", async ({ page }) => {
  const { token } = await authorizeMcp(page, true, "working-cv:read working-cv:edit", []);
  const denied = await sendMcp(page.request, token.access_token, "tools/call", {
    name: "delete_account",
    arguments: { confirmation: "DELETE MY WORKING.CV ACCOUNT" },
  });
  expect(denied.result?.isError).toBe(true);
  expect(denied.result?.content?.[0]?.text).toContain("working-cv:account-delete");
});

test("opens MCP connection guidance from the connections group", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => window.localStorage.setItem("theme", "dark"));
  await page.goto("/dashboard");

  const navigation = page.getByRole("navigation", { name: "CV content" });
  await navigation.getByRole("link", { name: "MCP connections" }).click();

  await expect(page).toHaveURL("/mcp");
  await expect(page.getByRole("heading", { name: "MCP connections", level: 2 })).toBeVisible();
  await expect(page.getByText("working-cv:read", { exact: true })).toBeVisible();
  await Promise.all(
    ["edit", "publish", "media-delete", "account-delete"].map((scope) =>
      expect(page.getByText(`working-cv:${scope}`, { exact: true })).toBeVisible(),
    ),
  );
  await expect(page.getByText("Streamable HTTP endpoint")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  const copyCodex = page.getByRole("button", { name: "Copy Codex" });
  await copyCodex.click();
  await expect(copyCodex).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "codex mcp add working-cv",
  );
});

test("shows actionable feedback when copying an MCP command fails", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw new Error("Clipboard permission denied");
        },
      },
    });
  });
  await page.goto("/mcp");
  const copy = page.getByRole("button", { name: "Copy Codex" });
  await copy.click();
  await expect(page.getByRole("alert")).toContainText("Could not copy");
  await expect(copy).toBeEnabled();
  await expect(copy).toHaveText("Copy");
});
