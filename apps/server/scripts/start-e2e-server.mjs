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
   INSERT INTO public_cv (user_id, payload, version, discoverable, display_name, headline, location)
   VALUES (
     'explore-user',
     '{"profile":{"displayName":"Explore User","headline":"Product designer","location":"Seoul","links":[]},"positions":[],"projects":[],"positionOrder":[],"projectOrder":[]}',
     1,
     1,
     'Explore User',
     'Product designer',
     'Seoul'
   );
   INSERT INTO session (id, expires_at, token, user_id)
   VALUES ('e2e-session', 4102444800, 'working-cv-e2e-session', 'e2e-user');`,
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
    `BETTER_AUTH_URL:${serverOrigin}`,
    "--var",
    `WEB_ORIGINS:${webOrigin}`,
    "--var",
    "ACCOUNT_RECOVERY_KEK:MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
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
