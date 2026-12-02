import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { parseArgs, promisify } from "node:util";

type QueryParameters = Array<string | number | null>;
type RemoteD1Query = (sql: string, params?: QueryParameters) => Promise<unknown[]>;
type RemoteConfig = {
  account_id?: string;
  d1_databases?: Array<{ binding: string; database_id?: string }>;
};
type CommandOptions = { cwd: string; env: NodeJS.ProcessEnv };
type Dependencies = {
  readConfig: (path: string) => Promise<RemoteConfig>;
  runWrangler: (args: string[], options: CommandOptions) => Promise<string>;
  fetch: (url: string, init: RequestInit) => Promise<Pick<Response, "ok" | "json">>;
};

const executeFile = promisify(execFile);
const defaults: Dependencies = {
  async readConfig(path) {
    const { unstable_readConfig } = await import("wrangler");
    return unstable_readConfig({ config: path }, { hideWarnings: true });
  },
  async runWrangler(args, options) {
    const { stdout } = await executeFile(
      "bun",
      ["--no-env-file", "--silent", "run", "wrangler", ...args],
      {
        ...options,
        encoding: "utf8",
        maxBuffer: 1024 * 1024,
        timeout: 60_000,
        windowsHide: true,
      },
    );
    return stdout;
  },
  fetch: (url, init) => fetch(url, init),
};

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function readD1Target() {
  const {
    values: { local, remote, "persist-to": directories },
  } = parseArgs({
    options: {
      local: { type: "boolean", default: false },
      remote: { type: "boolean", default: false },
      "persist-to": { type: "string", multiple: true },
    },
  });
  if (remote === local) throw new Error("Choose exactly one D1 target with --local or --remote");
  const persistTo = directories?.[0];
  if (directories && (directories.length !== 1 || !persistTo))
    throw new Error("Pass --persist-to once with a directory");
  if (remote && persistTo) throw new Error("--persist-to is only valid with --local");
  return { remote, persistTo };
}

export function readD1Rows(statements: unknown, count: number): unknown[] {
  if (!Array.isArray(statements) || statements.length !== count) {
    throw new Error("Unexpected D1 statement count");
  }
  return statements.flatMap((statement: unknown) => {
    const { success, results } = record(statement);
    if (
      success !== true ||
      !Array.isArray(results) ||
      results.some((row: unknown) => row === null || typeof row !== "object" || Array.isArray(row))
    ) {
      throw new Error("Invalid D1 statement result");
    }
    return results;
  });
}

function credentialHeaders(value: unknown): Record<string, string> {
  const credentials = record(value);
  if (
    (credentials.type === "api_token" || credentials.type === "oauth") &&
    typeof credentials.token === "string" &&
    credentials.token.length > 0
  ) {
    return { Authorization: `Bearer ${credentials.token}` };
  }
  if (
    credentials.type === "api_key" &&
    typeof credentials.key === "string" &&
    credentials.key.length > 0 &&
    typeof credentials.email === "string" &&
    credentials.email.length > 0
  ) {
    return { "X-Auth-Key": credentials.key, "X-Auth-Email": credentials.email };
  }
  throw new Error("Remote D1 authentication is unavailable");
}

export async function createRemoteD1Query(
  { serverRoot, env = process.env }: { serverRoot: string; env?: NodeJS.ProcessEnv },
  dependencies: Dependencies = defaults,
): Promise<RemoteD1Query> {
  let config: RemoteConfig;
  try {
    config = await dependencies.readConfig(resolve(serverRoot, "wrangler.jsonc"));
  } catch {
    throw new Error("Unable to read remote D1 configuration");
  }
  const databases = config.d1_databases?.filter(({ binding }) => binding === "DB") ?? [];
  const databaseId = databases[0]?.database_id;
  if (
    databases.length !== 1 ||
    !databaseId ||
    !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(databaseId)
  ) {
    throw new Error("Remote D1 requires one configured DB database identifier");
  }

  const commandOptions = {
    cwd: serverRoot,
    env: {
      ...env,
      CI: "true",
      WRANGLER_LOG: "log",
      WRANGLER_WRITE_LOGS: "false",
      WRANGLER_LOG_SANITIZE: "true",
      WRANGLER_SEND_METRICS: "false",
    },
  };
  let accountId = config.account_id || env.CLOUDFLARE_ACCOUNT_ID;
  if (!accountId) {
    let identity: Record<string, unknown>;
    try {
      identity = record(
        JSON.parse(await dependencies.runWrangler(["whoami", "--json"], commandOptions)),
      );
    } catch {
      throw new Error("Unable to identify the remote D1 account");
    }
    if (
      identity.loggedIn !== true ||
      !Array.isArray(identity.accounts) ||
      identity.accounts.length !== 1
    ) {
      throw new Error("Configure account_id when remote D1 account selection is ambiguous");
    }
    const id = record(identity.accounts[0]).id;
    accountId = typeof id === "string" ? id : undefined;
  }
  if (!accountId || !/^[a-f\d]{32}$/i.test(accountId)) {
    throw new Error("Remote D1 requires a valid account identifier");
  }

  let headers: Record<string, string>;
  try {
    headers = credentialHeaders(
      JSON.parse(await dependencies.runWrangler(["auth", "token", "--json"], commandOptions)),
    );
  } catch {
    throw new Error("Remote D1 authentication is unavailable");
  }
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;

  return async (sql, params = []) => {
    try {
      const response = await dependencies.fetch(endpoint, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ sql, params }),
        redirect: "error",
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error();
      const body = record(await response.json());
      if (body.success !== true || (Array.isArray(body.errors) && body.errors.length > 0)) {
        throw new Error();
      }
      return readD1Rows(body.result, 1);
    } catch {
      throw new Error("Remote D1 query failed; inspect the operation outcome before retrying");
    }
  };
}
