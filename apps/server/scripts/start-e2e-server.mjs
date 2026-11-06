import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { executeD1, runWrangler } from "./lib/d1-test-harness.mjs";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repositoryRoot = resolve(serverRoot, "../..");
const persistTo = process.env.E2E_PERSIST_TO
  ? resolve(repositoryRoot, process.env.E2E_PERSIST_TO)
  : resolve(repositoryRoot, ".e2e/d1");
const secret = "working-cv-e2e-secret-with-32-characters";
const cvDocumentKey = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const serverPort = process.env.E2E_SERVER_PORT ?? "8787";
const webPort = process.env.E2E_WEB_PORT ?? "3000";
const serverOrigin = `http://localhost:${serverPort}`;
const webOrigin = `http://localhost:${webPort}`;

rmSync(persistTo, { force: true, recursive: true });
runWrangler(serverRoot, persistTo, ["d1", "migrations", "apply", "working-cv-db"]);
executeD1(
  serverRoot,
  persistTo,
  `INSERT INTO user (id, name, email, email_verified, username)
   VALUES ('e2e-user', 'E2E User', 'e2e@example.com', 1, 'e2e-user');
   INSERT INTO user (id, name, email, email_verified, username)
   VALUES ('explore-user', 'Explore User', 'explore@example.com', 1, 'explore-user');
   INSERT INTO user (id, name, email, email_verified, username)
   VALUES ('mcp-delete-user', 'MCP Delete User', 'mcp-delete@example.com', 1, 'mcp-delete-user');
   INSERT INTO public_cv (user_id, payload, version, discoverable, display_name, headline, location)
   VALUES (
     'explore-user',
     '{"profile":{"displayName":"Explore User","headline":"Product designer building clear, useful experiences","bio":"I turn complex product problems into thoughtful, accessible interfaces.","location":"Seoul, South Korea","links":[]},"positions":[{"id":"position-1","company":"Working Studio","role":"Product Designer","employmentType":"full-time","showInCv":true,"location":"Seoul, South Korea","startDate":"2024-05"}],"educations":[{"id":"education-1","institution":"Design University","showInCv":true,"degree":"Bachelor of Design","startDate":"2020-03","endDate":"2024-02","location":"Seoul, South Korea"}],"projects":[{"id":"project-1","title":"Open design system","showInCv":true,"description":"A shared foundation for consistent product experiences.","startDate":"2025-01"}],"certifications":[],"positionOrder":["position-1"],"educationOrder":["education-1"],"projectOrder":["project-1"],"certificationOrder":[]}',
     1,
     1,
     'Explore User',
     'Product designer',
     'Seoul'
   );
   INSERT INTO user (id, name, email, email_verified, username)
   VALUES ('insights-owner', 'Insights Owner', 'insights@example.com', 1, 'insights-owner');
   INSERT INTO public_cv (user_id, payload, version, discoverable, display_name)
   VALUES ('insights-owner', '{"profile":{"displayName":"Insights Owner"},"positions":[],"educations":[],"projects":[],"certifications":[],"positionOrder":[],"educationOrder":[],"projectOrder":[],"certificationOrder":[]}', 1, 0, 'Insights Owner');
   INSERT INTO session (id, expires_at, token, user_id)
   VALUES ('insights-session', 4102444800, 'working-cv-insights-session', 'insights-owner');
   INSERT INTO session (id, expires_at, token, user_id)
   VALUES ('e2e-session', 4102444800, 'working-cv-e2e-session', 'e2e-user');
   INSERT INTO session (id, expires_at, token, user_id)
   VALUES (
     'mcp-delete-session',
     4102444800,
     'working-cv-mcp-delete-session',
     'mcp-delete-user'
   );
   INSERT INTO legal_acceptance (id,user_id,terms_version,privacy_version,accepted_at,locale,age_14_confirmed)
   SELECT 'legal-' || id,id,'2026-08-23','2026-09-26',1790812800,'en',1 FROM user;`,
);

const child = spawn(
  "yarn",
  [
    "wrangler",
    "dev",
    "--port",
    serverPort,
    "--persist-to",
    persistTo,
    "--var",
    `BETTER_AUTH_SECRET:${secret}`,
    "--var",
    "CV_DOCUMENT_ACTIVE_KEY_ID:v1",
    "--var",
    `CV_DOCUMENT_KEY_V1:${cvDocumentKey}`,
    "--var",
    `BETTER_AUTH_URL:${serverOrigin}`,
    "--var",
    `WEB_ORIGINS:${webOrigin}`,
    "--var",
    "DEV_AUTH_ENABLED:true",
  ],
  { cwd: serverRoot, stdio: "inherit" },
);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exitCode = code ?? 1;
});
