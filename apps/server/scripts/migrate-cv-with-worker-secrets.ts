import { execFile, spawn, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { unstable_readConfig } from "wrangler";

const executeFile = promisify(execFile);
const serverRoot = resolve(import.meta.dirname, "..");
const controller = new AbortController();
type MigrationConfig = {
  name?: string;
  account_id?: string;
  compatibility_date?: string;
  compatibility_flags?: string[];
  d1_databases: Array<{ binding: string; database_id?: string; database_name?: string }>;
};

async function availablePort(): Promise<number> {
  const server = createServer();
  return new Promise((resolvePort, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Local migration port is unavailable"));
        return;
      }
      server.close((error) => (error ? reject(error) : resolvePort(address.port)));
    });
  });
}

async function stop(child: ChildProcess) {
  if (!child.pid) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    return;
  }
  await Promise.race([new Promise<void>((done) => child.once("exit", () => done())), delay(2_000)]);
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    return;
  }
}

async function printResult(response: Response) {
  if (!response.ok) throw new Error(`Migration Worker rejected the operation (${response.status})`);
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("counts" in result)) {
    throw new Error("Migration Worker returned an invalid result");
  }
  console.log(JSON.stringify(result));
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== "--apply")) {
    throw new Error("Use no arguments for validation or --apply for migration");
  }
  const apply = args.includes("--apply");
  const config: MigrationConfig = unstable_readConfig(
    { config: resolve(serverRoot, "wrangler.jsonc"), env: "" },
    { hideWarnings: true },
  );
  const databases = config.d1_databases.filter(({ binding }) => binding === "DB");
  const database = databases[0];
  if (!config.name || databases.length !== 1 || !database?.database_id) {
    throw new Error("A configured Worker and DB binding are required");
  }
  const childEnv: NodeJS.ProcessEnv = {
    ...process.env,
    CI: "true",
    BROWSER: "none",
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
    CLOUDFLARE_INCLUDE_PROCESS_ENV: "false",
    CLOUDFLARE_ENV: "",
    WRANGLER_WRITE_LOGS: "false",
    WRANGLER_LOG_SANITIZE: "true",
    WRANGLER_SEND_METRICS: "false",
  };
  for (const name of Object.keys(childEnv)) {
    if (name.startsWith("CV_DOCUMENT_")) delete childEnv[name];
  }
  let accountId = config.account_id || process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!accountId) {
    const { stdout } = await executeFile("yarn", ["wrangler", "whoami", "--json"], {
      cwd: serverRoot,
      env: childEnv,
      timeout: 60_000,
      maxBuffer: 1024 * 1024,
    });
    const identity = JSON.parse(stdout) as { accounts?: Array<{ id: string }> };
    if (identity.accounts?.length !== 1) throw new Error("Explicit account selection is required");
    accountId = identity.accounts[0]?.id;
  }
  if (!accountId || !/^[a-f\d]{32}$/i.test(accountId)) throw new Error("Invalid Worker account");
  const artifacts = resolve(serverRoot, ".artifacts");
  await mkdir(artifacts, { recursive: true, mode: 0o700 });
  const directory = await mkdtemp(resolve(artifacts, "cv-migration-preview-"));
  let child: ChildProcess | undefined;
  const cancel = () => controller.abort();
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const token = Array.from(randomBytes(32), (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
    const authorizationDigest = createHash("sha256").update(token).digest("hex");
    const expiresAt = Date.now() + 5 * 60_000;
    const entry = resolve(directory, "entry.ts");
    const configPath = resolve(directory, "wrangler.jsonc");
    const handlerPath = resolve(serverRoot, "scripts/lib/cv-contract-migration-worker.ts");
    await writeFile(
      entry,
      `import { createMigrationWorker } from ${JSON.stringify(handlerPath)};\nexport default createMigrationWorker(${JSON.stringify({ authorizationDigest, expiresAt })});\n`,
      { mode: 0o600 },
    );
    await writeFile(
      configPath,
      JSON.stringify({
        name: config.name,
        account_id: accountId,
        main: entry,
        compatibility_date: config.compatibility_date,
        compatibility_flags: config.compatibility_flags,
        limits: { cpu_ms: 1_000 },
        d1_databases: [{ ...database, preview_database_id: database.database_id }],
      }),
      { mode: 0o600 },
    );
    const port = await availablePort();
    child = spawn(
      "yarn",
      [
        "wrangler",
        "dev",
        "--remote",
        "--config",
        configPath,
        "--ip",
        "127.0.0.1",
        "--port",
        String(port),
        "--inspector-port",
        "0",
        "--no-live-reload",
        "--no-show-interactive-dev-session",
      ],
      { cwd: directory, env: childEnv, stdio: "ignore", detached: true },
    );
    let startupError = false;
    child.once("error", () => {
      startupError = true;
    });
    const startupDeadline = Date.now() + 90_000;
    const endpoint = `http://127.0.0.1:${port}/__cv-contract-migration`;
    async function request(shouldApply: boolean, timeout = 60_000) {
      return fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ apply: shouldApply }),
        redirect: "error",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]),
      });
    }
    async function validateReady(): Promise<Response> {
      if (
        controller.signal.aborted ||
        startupError ||
        child?.exitCode !== null ||
        Date.now() > startupDeadline
      ) {
        throw new Error("Temporary migration Worker did not start");
      }
      let response: Response | undefined;
      try {
        response = await request(false, 5_000);
      } catch {
        response = undefined;
      }
      if (!response || response.status === 503) {
        await delay(1_000);
        return validateReady();
      }
      return response;
    }
    await printResult(await validateReady());
    if (apply) {
      const checkpoint = await executeFile("yarn", ["db:checkpoint:remote"], {
        cwd: serverRoot,
        env: childEnv,
        timeout: 60_000,
      });
      console.log(checkpoint.stdout.trim());
      await printResult(await request(true));
      await printResult(await request(false));
    }
    console.log(
      JSON.stringify({
        status: "complete",
        mode: apply ? "apply" : "dry-run",
        expiresAt: new Date(expiresAt).toISOString(),
      }),
    );
  } finally {
    process.removeListener("SIGINT", cancel);
    process.removeListener("SIGTERM", cancel);
    if (child) await stop(child);
    await rm(directory, { recursive: true, force: true });
  }
}

await main().catch(() => {
  console.error(
    "Worker-bound CV migration failed; no keys or document contents were exported. Verify the outcome before retrying.",
  );
  process.exitCode = 1;
});
