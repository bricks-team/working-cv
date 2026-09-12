#!/usr/bin/env node

import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { executeD1 } from "../apps/server/scripts/lib/d1-test-harness.mjs";

const root = process.cwd();
const serverPort = process.env.QA_SERVER_PORT ?? "8878";
const webPort = process.env.QA_WEB_PORT ?? "3077";
const serverUrl = `http://localhost:${serverPort}`;
const webUrl = `http://localhost:${webPort}`;
const timestamp = new Date().toISOString().replaceAll(/[:.]/g, "-");
const outputDirectory = resolve(root, ".artifacts/browser-qa", timestamp);
const persistTo = resolve(outputDirectory, "d1");
const serverRoot = resolve(root, "apps/server");
const session = `working-cv-qa-${process.pid}`;
const children = [];

mkdirSync(outputDirectory, { recursive: true });

function start(command, args, env = {}) {
  const detached = process.platform !== "win32";
  const child = spawn(command, args, {
    cwd: root,
    detached,
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  children.push(child);
  return child;
}

function stop(child) {
  if (process.platform === "win32" || child.pid === undefined) {
    child.kill("SIGTERM");
    return;
  }
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}

async function waitFor(url, timeout = 120_000) {
  const deadline = Date.now() + timeout;
  async function poll() {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return;
    if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${url}`);
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
    return poll();
  }
  return poll();
}

function browser(args, outputName) {
  const result = execFileSync(
    "yarn",
    ["dlx", "agent-browser@0.33.2", "--session", session, ...args],
    { cwd: root, encoding: "utf8" },
  );
  if (outputName) {
    const jsonStart = result.search(/(?:^|\n)\{/);
    const artifact = outputName.endsWith(".json")
      ? jsonStart >= 0
        ? result.slice(jsonStart + (result[jsonStart] === "\n" ? 1 : 0)).trim()
        : result
      : result
          .split("\n")
          .filter((line) => !line.startsWith("➤ "))
          .join("\n")
          .trimStart();
    writeFileSync(resolve(outputDirectory, outputName), artifact);
  }
  return result;
}

async function run() {
  start("yarn", ["workspace", "@working-cv/server", "dev:e2e"], {
    E2E_PERSIST_TO: persistTo,
    E2E_SERVER_PORT: serverPort,
    E2E_WEB_PORT: webPort,
  });
  await waitFor(`${serverUrl}/health`);
  start("yarn", ["workspace", "@working-cv/web", "dev", "--port", webPort], {
    VITE_SERVER_URL: serverUrl,
  });
  await waitFor(webUrl);

  browser(["open", webUrl]);
  browser(["wait", "1000"]);
  browser(["screenshot", resolve(outputDirectory, "01-home.png"), "--full"]);
  browser(["snapshot", "-i"], "01-home.snapshot.txt");

  browser(["open", `${webUrl}/explore`]);
  browser(["wait", "1000"]);
  browser(["screenshot", resolve(outputDirectory, "02-explore.png"), "--full"]);
  browser(["snapshot", "-i"], "02-explore.snapshot.txt");
  browser(["a11y", "--json"], "02-explore.a11y.json");
  browser(["vitals", "--json"], "02-explore.vitals.json");

  browser(["open", `${webUrl}/explore-user`]);
  browser(["wait", "1000"]);
  browser(["eval", "document.documentElement.setAttribute('data-theme', 'dark')"]);
  browser(["screenshot", resolve(outputDirectory, "03-public-cv.png"), "--full"]);
  browser(["snapshot", "-i"], "03-public-cv.snapshot.txt");
  browser(["eval", "document.documentElement.setAttribute('data-theme', 'light')"]);
  browser(["screenshot", resolve(outputDirectory, "03-public-cv-light.png"), "--full"]);

  browser(["set", "viewport", "390", "844"]);
  browser(["open", `${webUrl}/explore-user`]);
  browser(["wait", "--load", "networkidle"]);
  browser([
    "eval",
    `(() => {
      if (!document.querySelector("[data-public-cv]")) {
        throw new Error("The public CV did not finish rendering on mobile");
      }
      return true;
    })()`,
  ]);
  browser(["eval", "window.scrollTo(0, 0)"]);
  browser(["eval", "document.documentElement.setAttribute('data-theme', 'light')"]);
  browser(["screenshot", resolve(outputDirectory, "03-public-cv-mobile.png")]);
  browser(["open", `${webUrl}/explore`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "04-explore-mobile.png"), "--full"]);

  browser(["set", "viewport", "1280", "900"]);
  browser(["open", `${webUrl}/faq`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "04-faq.png"), "--full"]);
  browser(["snapshot", "-i"], "04-faq.snapshot.txt");
  browser(["a11y", "--json"], "04-faq.a11y.json");
  browser(["open", `${webUrl}/support`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "04-support.png"), "--full"]);
  browser(["snapshot", "-i"], "04-support.snapshot.txt");
  browser(["open", `${webUrl}/legals/privacy`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "04-privacy.png"), "--full"]);
  browser(["open", `${webUrl}/legals/terms`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "04-terms.png"), "--full"]);
  browser(["open", `${webUrl}/login`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "05-login.png"), "--full"]);
  browser(["snapshot", "-i"], "05-login.snapshot.txt");
  browser(["find", "role", "checkbox", "click"]);
  browser(["find", "role", "button", "click", "--name", "Dev login"]);
  browser(["wait", "1500"]);
  browser(["screenshot", resolve(outputDirectory, "05-dashboard.png"), "--full"]);
  browser(["snapshot", "-i"], "05-dashboard.snapshot.txt");
  browser(["open", `${webUrl}/insights`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "05-insights.png"), "--full"]);
  browser(["snapshot", "-i"], "05-insights.snapshot.txt");
  browser(["open", `${webUrl}/mcp`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "05-mcp.png"), "--full"]);
  browser(["snapshot", "-i"], "05-mcp.snapshot.txt");
  browser(["open", `${webUrl}/dashboard?section=settings`]);
  browser(["wait", "--load", "networkidle"]);
  browser(["eval", "window.scrollTo(0, 0)"]);
  browser(["screenshot", resolve(outputDirectory, "05-settings.png"), "--full"]);
  browser(["screenshot", resolve(outputDirectory, "05-settings-viewport.png")]);
  browser(["snapshot", "-i"], "05-settings.snapshot.txt");
  browser(["set", "viewport", "390", "844"]);
  browser([
    "eval",
    `(() => {
      Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: 5 });
      Object.defineProperty(navigator, "platform", { configurable: true, value: "Linux armv8l" });
      Object.defineProperty(navigator, "userAgent", {
        configurable: true,
        value: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36",
      });
      Object.defineProperty(navigator, "canShare", {
        configurable: true,
        value: () => {
          window.__androidShareAttempted = true;
          throw new DOMException("Unsupported file", "TypeError");
        },
      });
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: () => {
          window.__androidShareAttempted = true;
          throw new DOMException("Share should not run", "NotAllowedError");
        },
      });
      const originalCreateObjectUrl = URL.createObjectURL.bind(URL);
      URL.createObjectURL = function (blob) {
        window.__androidPdfBlob = blob;
        return originalCreateObjectUrl(blob);
      };
      const originalClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        window.__androidPdfDownload = {
          connected: this.isConnected,
          href: this.href,
          name: this.download,
        };
        HTMLAnchorElement.prototype.click = originalClick;
      };
      return true;
    })()`,
  ]);
  browser(["find", "role", "button", "click", "--name", "Save as PDF"]);
  browser(["find", "role", "button", "click", "--name", "Create PDF"]);
  browser(["wait", "10000"]);
  browser(
    [
      "eval",
      `(async () => {
        const result = window.__androidPdfDownload;
        const file = window.__androidPdfBlob;
        if (!result?.connected) throw new Error("The Android download link was not connected");
        if (window.__androidShareAttempted) throw new Error("Android entered the native share path");
        if (!/^dev-user-working\\.cv-\\d{14}\\.pdf$/.test(result?.name ?? "")) {
          throw new Error("The Android PDF filename is invalid");
        }
        if (!(file instanceof Blob)) throw new Error("The Android PDF blob is missing");
        const header = await file.slice(0, 5).text();
        if (header !== "%PDF-") throw new Error("The Android download is not a PDF");
        return { connected: result.connected, header, name: result.name, type: file.type };
      })()`,
    ],
    "05-android-pdf.assertion.json",
  );
  browser(["screenshot", resolve(outputDirectory, "05-android-pdf.png"), "--full"]);
  browser(["set", "viewport", "1280", "900"]);
  browser([
    "eval",
    `(() => {
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const body = String(init?.body ?? "");
        if (body.includes("useCvMutationsPublishMutation")) {
          window.fetch = originalFetch;
          return new Response(
            JSON.stringify({
              data: { publishCv: null },
              errors: [{ message: "Temporary publication failure" }],
            }),
            { headers: { "Content-Type": "application/json" }, status: 200 },
          );
        }
        return originalFetch(input, init);
      };
      return true;
    })()`,
  ]);
  browser(["find", "role", "combobox", "click", "--name", "Who can see it"]);
  browser(["find", "role", "option", "click", "--name", "Anyone"]);
  browser(["wait", "500"]);
  browser(
    [
      "eval",
      `(() => {
        const visibilityControl = document.querySelector('[role="combobox"][aria-label="Who can see it"]');
        const alert = document.querySelector('[data-snackbar-content][role="alert"]');
        const callout = document.querySelector('[data-dashboard-fetch-error]');
        if (!visibilityControl?.textContent?.includes("Only me")) {
          throw new Error("Visibility did not roll back after publication failure");
        }
        if (!alert) throw new Error("The danger snackbar was not shown");
        if (callout) throw new Error("A publication failure rendered the dashboard callout");
        return {
          calloutVisible: false,
          message: alert.textContent?.trim(),
          visibility: visibilityControl.textContent?.trim(),
          role: alert.getAttribute("role"),
        };
      })()`,
    ],
    "05-publication-error.assertion.json",
  );
  browser(["screenshot", resolve(outputDirectory, "05-publication-error.png"), "--full"]);
  browser(["snapshot", "-i"], "05-publication-error.snapshot.txt");
  executeD1(serverRoot, persistTo, "UPDATE user SET username = NULL WHERE id = 'dev-user';");
  browser(["open", `${webUrl}/onboarding/getting-started`]);
  browser(["wait", "500"]);
  browser(["screenshot", resolve(outputDirectory, "06-onboarding.png"), "--full"]);
  browser(["snapshot", "-i"], "06-onboarding.snapshot.txt");
  browser(["a11y", "--json"], "06-onboarding.a11y.json");
  browser(["errors"], "browser-errors.txt");

  writeFileSync(
    resolve(outputDirectory, "manifest.json"),
    `${JSON.stringify({ completedAt: new Date().toISOString(), serverUrl, webUrl }, null, 2)}\n`,
  );
  process.stdout.write(`Browser QA evidence: ${outputDirectory}\n`);
}

try {
  await run();
} finally {
  try {
    browser(["close"]);
  } catch (error) {
    void error;
  }
  for (const child of children.toReversed()) stop(child);
}
