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

test("authenticates and updates the CV through remote MCP", async ({ page, request }) => {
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

  await page.goto(authorizeUrl.toString());
  await expect(page.getByRole("heading", { name: "Connect working.cv Playwright?" })).toBeVisible();
  await expect(page.locator(".brand img")).toHaveAttribute(
    "src",
    "https://www.working.cv/working-cv-wordmark.svg",
  );
  await expect(page.locator(".brand img")).toHaveAttribute("alt", "working.cv");
  await expect(page.getByText("Read your working.cv data")).toBeVisible();
  await expect(page.getByText("Update your working.cv data")).toBeVisible();
  await expect(page.getByRole("button", { name: "Deny" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Allow access" })).toBeVisible();
  expect(
    await page
      .getByRole("heading", { name: "Connect working.cv Playwright?" })
      .evaluate((node) => ({
        fontSize: getComputedStyle(node).fontSize,
        fontWeight: getComputedStyle(node).fontWeight,
      })),
  ).toEqual({ fontSize: "20px", fontWeight: "600" });
  expect(
    await page
      .getByRole("heading", { name: "Connect working.cv Playwright?" })
      .evaluate((node) => getComputedStyle(node).fontFamily),
  ).toContain("Pretendard Variable");
  await expect(page.locator("main")).toHaveCSS("border-radius", "16px");
  await expect(page.locator(".brand img")).toHaveCSS("height", "12px");
  await expect(page.locator(".lede")).toHaveCSS("font-size", "14px");
  await expect(page.locator(".check").first()).toHaveCSS("height", "18px");
  await expect(page.locator(".check svg").first()).toHaveCSS("height", "14px");
  await expect(page.getByRole("button", { name: "Allow access" })).toHaveCSS("min-height", "40px");
  await expect(page.locator(".check svg").first()).toHaveAttribute("viewBox", "0 0 24 24");
  await expect(page.locator('.check path[d="M5 12l5 5l10 -10"]')).toHaveCount(2);
  expect(
    await page
      .locator("li")
      .first()
      .evaluate((row) => {
        const icon = row.querySelector(".permission-icon")?.getBoundingClientRect();
        const labelElement = row.querySelector("strong");
        const label = labelElement?.getBoundingClientRect();
        if (!icon || !label || !labelElement) {
          throw new Error("Permission row alignment targets are missing");
        }
        return {
          lineHeightDelta: Math.abs(
            icon.height - Number.parseFloat(getComputedStyle(labelElement).lineHeight),
          ),
          topDelta: Math.abs(icon.top - label.top),
        };
      }),
  ).toEqual({ lineHeightDelta: 0, topDelta: 0 });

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

test("opens MCP connection guidance from the AI Integration sidebar group", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => window.localStorage.setItem("theme", "dark"));
  await page.goto("/dashboard");

  const navigation = page.getByRole("navigation", { name: "CV content" });
  await expect(navigation.getByText("AI Integration", { exact: true })).toBeVisible();
  await navigation.getByRole("link", { name: "MCP connection" }).click();

  await expect(page).toHaveURL("/mcp");
  await expect(page.getByRole("heading", { name: "MCP connections", level: 2 })).toBeVisible();
  await expect(page.getByText("working-cv:read", { exact: true })).toBeVisible();
  await expect(page.getByText("working-cv:write", { exact: true })).toBeVisible();
  await expect(page.getByText("Streamable HTTP endpoint")).toBeVisible();
  await expect(page.getByText("GitHub Copilot", { exact: true })).toBeVisible();
  await expect(page.getByText("Paseo", { exact: true })).toBeVisible();
  const authCards = page.locator('[aria-labelledby="mcp-auth-heading"] li');
  await expect(authCards).toHaveCount(3);
  const authCardStyles = await authCards.first().evaluate((card) => {
    const cardStyle = getComputedStyle(card);
    const textStyle = getComputedStyle(card.querySelector("p") as HTMLElement);
    return {
      background: cardStyle.backgroundColor,
      borderStyle: cardStyle.borderTopStyle,
      textColor: textStyle.color,
    };
  });
  expect(authCardStyles.background).not.toBe("rgba(0, 0, 0, 0)");
  expect(authCardStyles.borderStyle).toBe("solid");
  expect(authCardStyles.textColor).not.toBe(authCardStyles.background);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page
      .locator("pre")
      .first()
      .evaluate((command) => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = "var(--background-neutral)";
        probe.style.color = "var(--foreground-neutral)";
        document.body.appendChild(probe);
        const commandStyle = getComputedStyle(command);
        const probeStyle = getComputedStyle(probe);
        const matchesThemeTokens = {
          background: commandStyle.backgroundColor === probeStyle.backgroundColor,
          foreground: commandStyle.color === probeStyle.color,
        };
        probe.remove();
        return matchesThemeTokens;
      }),
  ).toEqual({ background: true, foreground: true });
  await expect(page.locator("pre").first()).toHaveCSS("border-radius", "8px");
  await expect(page.getByRole("button", { name: "Copy Streamable HTTP endpoint" })).toHaveCSS(
    "height",
    "28px",
  );

  const copyCodex = page.getByRole("button", { name: "Copy Codex" });
  await copyCodex.click();
  await expect(copyCodex).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "codex mcp add working-cv",
  );
});
