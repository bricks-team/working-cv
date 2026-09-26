import assert from "node:assert/strict";
import { inspect } from "node:util";
import { test } from "node:test";
import { createRemoteD1Query } from "./remote-d1-query";

const accountId = "a".repeat(32);
const configuredAccountId = "b".repeat(32);
const databaseId = "49710ce5-925a-4782-8847-c14e8f1eb28c";
const secret = "private-auth-token-that-must-not-appear-in-errors";
const config = { d1_databases: [{ binding: "DB", database_id: databaseId }] };
type Dependencies = NonNullable<Parameters<typeof createRemoteD1Query>[1]>;

function harness(overrides: Partial<Dependencies> = {}) {
  const commands: Array<{ args: string[]; options: { cwd: string; env: NodeJS.ProcessEnv } }> = [];
  const requests: Array<{ url: string; init: RequestInit }> = [];
  const dependencies: Dependencies = {
    readConfig: async (path) => {
      assert.equal(path, "/test/server/wrangler.jsonc");
      return config;
    },
    runWrangler: async (args, options) => {
      commands.push({ args, options });
      return JSON.stringify(
        args[0] === "whoami"
          ? { loggedIn: true, accounts: [{ id: accountId }] }
          : { type: "oauth", token: secret },
      );
    },
    fetch: async (url, init) => {
      requests.push({ url, init });
      return {
        ok: true,
        json: async () => ({ success: true, result: [{ success: true, results: [{ id: 1 }] }] }),
      };
    },
    ...overrides,
  };
  return { commands, requests, dependencies };
}

test("uses a single identified account and returns actual rows from every D1 result", async () => {
  const { commands, dependencies } = harness({
    fetch: async (url, init) => {
      assert.equal(
        url,
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`,
      );
      assert.equal(init.method, "POST");
      assert.equal(init.redirect, "error");
      assert.deepEqual(init.headers, {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      });
      assert.ok(typeof init.body === "string");
      assert.deepEqual(JSON.parse(init.body), { sql: "SELECT 1; SELECT 2;", params: [] });
      return {
        ok: true,
        json: async () => ({
          success: true,
          errors: [],
          result: [
            { success: true, results: [{ value: 1 }], meta: { rows_read: 1 } },
            { success: true, results: [{ value: 2 }], meta: { rows_read: 1 } },
          ],
        }),
      };
    },
  });
  const query = await createRemoteD1Query({ serverRoot: "/test/server", env: {} }, dependencies);
  assert.deepEqual(await query("SELECT 1; SELECT 2;"), [{ value: 1 }, { value: 2 }]);
  assert.deepEqual(
    commands.map(({ args }) => args),
    [
      ["whoami", "--json"],
      ["auth", "token", "--json"],
    ],
  );
});

test("keeps large payloads in bound request parameters and suppresses credential logging", async (context) => {
  const logs: unknown[][] = [];
  for (const method of ["log", "error", "warn", "info", "debug"] as const) {
    context.mock.method(console, method, (...args: unknown[]) => logs.push(args));
  }
  const { commands, requests, dependencies } = harness();
  const query = await createRemoteD1Query(
    {
      serverRoot: "/test/server",
      env: { WRANGLER_WRITE_LOGS: "true", WRANGLER_LOG: "debug", WRANGLER_LOG_SANITIZE: "false" },
    },
    dependencies,
  );
  const payload = `${"encrypted-payload".repeat(100_000)}'; DROP TABLE cv_document; --`;
  const sql =
    "UPDATE cv_document SET payload = ? WHERE user_id = ? AND payload = ? RETURNING user_id;";
  const params = [payload, "private-user", null, 42];
  await query(sql, params);
  const body = requests[0]?.init.body;
  assert.ok(typeof body === "string");
  assert.deepEqual(JSON.parse(body), { sql, params });
  for (const { args, options } of commands) {
    assert.equal(options.cwd, "/test/server");
    assert.equal(options.env.WRANGLER_WRITE_LOGS, "false");
    assert.equal(options.env.WRANGLER_LOG, "log");
    assert.equal(options.env.WRANGLER_LOG_SANITIZE, "true");
    assert.equal(options.env.WRANGLER_SEND_METRICS, "false");
    assert.equal(options.env.CI, "true");
    assert.doesNotMatch(args.join(" "), /private-user|encrypted-payload|UPDATE|private-auth/);
  }
  assert.deepEqual(logs, []);
});

test("uses configured account_id before environment selection without discovering accounts", async () => {
  const { commands, requests, dependencies } = harness({
    readConfig: async () => ({ ...config, account_id: configuredAccountId }),
  });
  const query = await createRemoteD1Query(
    { serverRoot: "/test/server", env: { CLOUDFLARE_ACCOUNT_ID: accountId } },
    dependencies,
  );
  await query("SELECT 1");
  assert.match(requests[0]?.url ?? "", new RegExp(`/accounts/${configuredAccountId}/`));
  assert.deepEqual(
    commands.map(({ args }) => args),
    [["auth", "token", "--json"]],
  );
});

test("accepts an explicitly configured environment account", async () => {
  const { commands, dependencies } = harness();
  await createRemoteD1Query(
    { serverRoot: "/test/server", env: { CLOUDFLARE_ACCOUNT_ID: accountId } },
    dependencies,
  );
  assert.deepEqual(
    commands.map(({ args }) => args),
    [["auth", "token", "--json"]],
  );
});

test("rejects missing or ambiguous accounts and database bindings before any query", async () => {
  await Promise.all(
    [[], [{ id: accountId }, { id: configuredAccountId }], [{ id: "invalid/id" }]].map(
      async (accounts) => {
        const { requests, dependencies } = harness({
          runWrangler: async () => JSON.stringify({ loggedIn: true, accounts }),
        });
        await assert.rejects(
          () => createRemoteD1Query({ serverRoot: "/test/server", env: {} }, dependencies),
          /account/,
        );
        assert.equal(requests.length, 0);
      },
    ),
  );
  await Promise.all(
    [
      [],
      config.d1_databases.concat(config.d1_databases),
      [{ binding: "DB", database_id: "invalid/id" }],
    ].map(async (d1_databases) => {
      const { commands, requests, dependencies } = harness({
        readConfig: async () => ({ d1_databases }),
      });
      await assert.rejects(
        () => createRemoteD1Query({ serverRoot: "/test/server", env: {} }, dependencies),
        /database identifier/,
      );
      assert.equal(commands.length, 0);
      assert.equal(requests.length, 0);
    }),
  );
});

test("accepts API token and API key credentials returned by Wrangler", async () => {
  await Promise.all(
    [
      { type: "api_token", token: secret },
      { type: "api_key", key: secret, email: "private@example.test" },
    ].map(async (credentials) => {
      const { requests, dependencies } = harness({
        readConfig: async () => ({ ...config, account_id: accountId }),
        runWrangler: async () => JSON.stringify(credentials),
      });
      const query = await createRemoteD1Query(
        { serverRoot: "/test/server", env: {} },
        dependencies,
      );
      await query("SELECT 1");
      assert.deepEqual(
        requests[0]?.init.headers,
        credentials.type === "api_key"
          ? {
              "X-Auth-Key": secret,
              "X-Auth-Email": "private@example.test",
              "Content-Type": "application/json",
            }
          : { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      );
    }),
  );
});

test("rejects HTTP, provider, statement and malformed responses without leaking details or retrying", async (context) => {
  const log = context.mock.method(console, "error", () => {});
  const responses = [
    { ok: false, json: async () => ({ errors: [{ message: secret }] }) },
    { ok: true, json: async () => ({ success: false, errors: [{ message: secret }] }) },
    {
      ok: true,
      json: async () => ({
        success: true,
        result: [{ success: false, error: secret, results: [] }],
      }),
    },
    {
      ok: true,
      json: async () => ({
        success: true,
        result: [{ success: true, results: [] }],
        errors: [{ message: secret }],
      }),
    },
    {
      ok: true,
      json: async () => ({
        success: true,
        result: [{ success: true, meta: { total_queries: 1 } }],
      }),
    },
    { ok: true, json: async () => ({ success: true, result: [] }) },
    {
      ok: true,
      json: async () => {
        throw new Error(secret);
      },
    },
  ];
  await Promise.all(
    responses.map(async (response) => {
      let requests = 0;
      const { dependencies } = harness({
        fetch: async () => {
          requests += 1;
          return response;
        },
      });
      const query = await createRemoteD1Query(
        { serverRoot: "/test/server", env: {} },
        dependencies,
      );
      await assert.rejects(
        () => query("UPDATE private_table SET payload = ?", [secret]),
        (error: unknown) => {
          assert.match(String(error), /Remote D1 query failed/);
          assert.doesNotMatch(inspect(error), /private-auth|private_table|payload|total_queries/);
          assert.equal(recordCause(error), undefined);
          return true;
        },
      );
      assert.equal(requests, 1);
    }),
  );
  assert.equal(log.mock.callCount(), 0);
});

function recordCause(error: unknown) {
  return error instanceof Error ? error.cause : undefined;
}

test("sanitizes configuration, credential subprocess, account and network exceptions", async () => {
  const privateError = Object.assign(new Error(secret), { stdout: secret, stderr: secret });
  await Promise.all(
    [
      {
        readConfig: async () => {
          throw privateError;
        },
      },
      {
        runWrangler: async () => {
          throw privateError;
        },
      },
      {
        runWrangler: async (args: string[]) =>
          args[0] === "whoami"
            ? JSON.stringify({ loggedIn: true, accounts: [{ id: accountId }] })
            : secret,
      },
      {
        runWrangler: async () => JSON.stringify({ type: "oauth", token: "" }),
        readConfig: async () => ({ ...config, account_id: accountId }),
      },
      {
        fetch: async () => {
          throw privateError;
        },
      },
    ].map(async (override) => {
      const { dependencies } = harness(override);
      await assert.rejects(
        async () => {
          const query = await createRemoteD1Query(
            { serverRoot: "/test/server", env: {} },
            dependencies,
          );
          await query("SELECT ?", [secret]);
        },
        (error: unknown) => {
          assert.doesNotMatch(inspect(error), /private-auth|stdout|stderr/);
          assert.equal(recordCause(error), undefined);
          return true;
        },
      );
    }),
  );
});
