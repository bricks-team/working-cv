import { execFile, spawn, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { unstable_readConfig } from "wrangler";
import { verifyAllDataPages, type DataVerificationRequest } from "./lib/data-verification-protocol";

const executeFile = promisify(execFile);
const serverRoot = resolve(import.meta.dirname, "..");
const controller = new AbortController();
type VerificationConfig = {
  name?: string;
  account_id?: string;
  compatibility_date?: string;
  compatibility_flags?: string[];
  d1_databases: Array<{ binding: string; database_id?: string; database_name?: string }>;
  r2_buckets: Array<{ binding: string; bucket_name: string }>;
};

async function availablePort(): Promise<number> {
  const server = createServer();
  return new Promise((resolvePort, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Local verification port is unavailable"));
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

function cancel() {
  controller.abort();
}

async function main() {
  if (process.argv.length !== 2) throw new Error("This command accepts no arguments");
  const config: VerificationConfig = unstable_readConfig(
    { config: resolve(serverRoot, "wrangler.jsonc"), env: "" },
    { hideWarnings: true },
  );
  const databases = config.d1_databases.filter(({ binding }) => binding === "DB");
  const database = databases[0];
  const buckets = config.r2_buckets.filter(({ binding }) => binding === "AVATARS");
  const bucket = buckets[0];
  if (
    !config.name ||
    databases.length !== 1 ||
    !database?.database_id ||
    buckets.length !== 1 ||
    !bucket?.bucket_name
  ) {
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
    const { stdout } = await executeFile(
      "bun",
      ["--no-env-file", "--silent", "run", "wrangler", "whoami", "--json"],
      {
        cwd: serverRoot,
        env: childEnv,
        timeout: 60_000,
        maxBuffer: 1024 * 1024,
      },
    );
    const identity = JSON.parse(stdout) as { accounts?: Array<{ id: string }> };
    if (identity.accounts?.length !== 1) throw new Error("Explicit account selection is required");
    accountId = identity.accounts[0]?.id;
  }
  if (!accountId || !/^[a-f\d]{32}$/i.test(accountId)) throw new Error("Invalid Worker account");
  const artifacts = resolve(serverRoot, ".artifacts");
  await mkdir(artifacts, { recursive: true, mode: 0o700 });
  const directory = await mkdtemp(resolve(artifacts, "cv-verification-preview-"));
  let child: ChildProcess | undefined;
  process.on("SIGINT", cancel);
  process.on("SIGTERM", cancel);
  try {
    const token = Array.from(randomBytes(32), (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
    const authorizationDigest = createHash("sha256").update(token).digest("hex");
    const expiresAt = Date.now() + 30 * 60_000;
    const entry = resolve(directory, "entry.ts");
    const configPath = resolve(directory, "wrangler.jsonc");
    const handlerPath = resolve(serverRoot, "scripts/lib/data-verification-worker.ts");
    await writeFile(
      entry,
      `import { createDataVerificationWorker } from ${JSON.stringify(handlerPath)};\nexport default createDataVerificationWorker(${JSON.stringify({ authorizationDigest, expiresAt })});\n`,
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
        r2_buckets: [{ ...bucket, preview_bucket_name: bucket.bucket_name }],
      }),
      { mode: 0o600 },
    );
    const port = await availablePort();
    child = spawn(
      "bun",
      [
        "--no-env-file",
        "--silent",
        "run",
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
    const endpoint = `http://127.0.0.1:${port}/__verify-data`;
    async function request(page: DataVerificationRequest) {
      return fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(page),
        redirect: "error",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]),
      });
    }
    async function validateReady(page: DataVerificationRequest): Promise<Response> {
      if (
        controller.signal.aborted ||
        startupError ||
        child?.exitCode !== null ||
        child.signalCode !== null ||
        Date.now() > startupDeadline
      ) {
        throw new Error("Temporary verification Worker did not start");
      }
      let response: Response | undefined;
      try {
        response = await request(page);
      } catch {
        response = undefined;
      }
      if (!response || response.status === 503) {
        await response?.body?.cancel();
        await delay(1_000, undefined, { signal: controller.signal });
        return validateReady(page);
      }
      return response;
    }
    let firstPage = true;
    const result = await verifyAllDataPages(
      async (page) => {
        const response = firstPage ? await validateReady(page) : await request(page);
        firstPage = false;
        return response;
      },
      () => {
        if (controller.signal.aborted || Date.now() >= expiresAt)
          throw new Error("Verification session expired or cancelled");
      },
    );
    console.log(JSON.stringify(result));
  } finally {
    try {
      if (child) await stop(child);
      await rm(directory, { recursive: true, force: true });
    } finally {
      process.removeListener("SIGINT", cancel);
      process.removeListener("SIGTERM", cancel);
    }
  }
}

await main().catch(() => {
  console.error(
    "Stored data verification failed. Resolve document, image registry, or key errors before deployment.",
  );
  process.exitCode = 1;
});
