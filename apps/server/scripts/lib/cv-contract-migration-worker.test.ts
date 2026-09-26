import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { test } from "node:test";
import { createEmptyCvDocument, parseCvDocument } from "@working-cv/cv-document";
import { createCvDocumentCipher, encryptedCvDocumentKeyId } from "../../src/cv-document-crypto";
import type { ServerBindings } from "../../src/env";
import { createMigrationWorker } from "./cv-contract-migration-worker";

const token = "isolated-migration-authentication-token";
const content = "private-personal-information-never-returned";
const key = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const expiresAt = 301_000;

async function authorizationDigest() {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
function request(body: unknown = { apply: false }, bearer: string | null = token) {
  return new Request("https://temporary.example/__cv-contract-migration", {
    method: "POST",
    headers:
      bearer === null
        ? {}
        : { authorization: `Bearer ${bearer}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function d1Fixture() {
  const sqlite = new DatabaseSync(":memory:");
  const directory = new URL("../../drizzle/", import.meta.url);
  for (const file of readdirSync(directory)
    .filter((name) => name.endsWith(".sql"))
    .sort())
    sqlite.exec(readFileSync(new URL(file, directory), "utf8"));
  const queries: string[] = [];
  let beforeQuery = (_query: string) => undefined;
  function prepare(query: string, params: SQLInputValue[] = []): D1PreparedStatement {
    const all = async <T>(): Promise<D1Result<T>> => {
      queries.push(query);
      beforeQuery(query);
      const results = sqlite.prepare(query).all(...params) as T[];
      return {
        success: true,
        results,
        meta: {
          changes: 0,
          duration: 0,
          last_row_id: 0,
          size_after: 0,
          rows_read: results.length,
          rows_written: 0,
          changed_db: false,
        },
      };
    };
    function raw<T = unknown[]>(options: { columnNames: true }): Promise<[string[], ...T[]]>;
    function raw<T = unknown[]>(options?: { columnNames?: false }): Promise<T[]>;
    async function raw<T = unknown[]>(options?: {
      columnNames?: boolean;
    }): Promise<T[] | [string[], ...T[]]> {
      const statement = sqlite.prepare(query);
      const values = statement.all(...params).map((row) => Object.values(row)) as T[];
      return options?.columnNames
        ? [statement.columns().map((column) => column.name), ...values]
        : values;
    }
    return {
      bind: (...values) =>
        prepare(
          query,
          values.map((value) => {
            if (
              value === null ||
              typeof value === "string" ||
              typeof value === "number" ||
              typeof value === "bigint" ||
              value instanceof Uint8Array
            )
              return value;
            throw new Error("Invalid fixture binding");
          }),
        ),
      all,
      run: all,
      first: async <T>(column?: string): Promise<T | null> => {
        const row = sqlite.prepare(query).get(...params);
        return (column ? (row?.[column] ?? null) : (row ?? null)) as T | null;
      },
      raw,
    };
  }
  const binding: D1Database = {
    prepare,
    dump: async () => new ArrayBuffer(0),
    exec: async (query) => {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    batch: async <T>(statements: D1PreparedStatement[]) =>
      Promise.all(statements.map((statement) => statement.all<T>())),
    withSession: () => ({
      prepare,
      batch: (statements) => binding.batch(statements),
      getBookmark: () => null,
    }),
  };
  return {
    sqlite,
    binding,
    queries,
    setBeforeQuery: (callback: (query: string) => undefined) => {
      beforeQuery = callback;
    },
  };
}

async function fixture() {
  const database = d1Fixture();
  database.sqlite.exec(
    "INSERT INTO user (id,name,email) VALUES ('private-owner','Owner','owner@example.test')",
  );
  const cipher = await createCvDocumentCipher({ activeKeyId: "v1", keys: { v1: key } });
  const legacy = {
    ...createEmptyCvDocument(),
    profile: { displayName: content, skills: ["Legacy"] },
  };
  const payload = await cipher.encrypt(JSON.stringify(legacy), "private-owner", 1);
  database.sqlite
    .prepare(
      "INSERT INTO cv_document (user_id,payload,version,revision) VALUES ('private-owner',?,1,7)",
    )
    .run(payload);
  database.sqlite
    .prepare(
      "INSERT INTO cv_document_revision (user_id,payload,version,revision,source) VALUES ('private-owner',?,1,6,'web')",
    )
    .run(payload);
  database.sqlite
    .prepare(
      "INSERT INTO cv_variant (id,user_id,name,locale,payload,version) VALUES ('saved','private-owner','Saved','en',?,1)",
    )
    .run(payload);
  database.sqlite
    .prepare(
      "INSERT INTO public_cv (user_id,payload,version,document_revision,public_url_enabled,share_token) VALUES ('private-owner',?,1,5,0,?)",
    )
    .run(
      JSON.stringify({ ...legacy, profile: { displayName: "Public snapshot", skills: [] } }),
      "a".repeat(22),
    );
  const bindings: ServerBindings = {
    DB: database.binding,
    CV_DOCUMENT_ACTIVE_KEY_ID: "v2",
    CV_DOCUMENT_KEY_V1: key,
    CV_DOCUMENT_KEY_V2: "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE",
  };
  let clock = 1_000;
  const worker = createMigrationWorker({
    authorizationDigest: await authorizationDigest(),
    expiresAt,
    now: () => clock,
  });
  return {
    ...database,
    bindings,
    cipher,
    payload,
    worker,
    setClock: (time: number) => {
      clock = time;
    },
  };
}

test("rejects unauthenticated, incorrect, and expired requests before querying D1", async () => {
  const { worker, bindings, queries, sqlite, setClock } = await fixture();
  try {
    assert.equal((await worker.fetch(request({}, null), bindings)).status, 404);
    assert.equal((await worker.fetch(request({}, "wrong-token"), bindings)).status, 404);
    assert.equal(
      (await worker.fetch(new Request("https://temporary.example/"), bindings)).status,
      404,
    );
    assert.equal(
      (
        await worker.fetch(
          new Request("https://temporary.example/__cv-contract-migration", {
            headers: { authorization: `Bearer ${token}` },
          }),
          bindings,
        )
      ).status,
      404,
    );
    setClock(expiresAt);
    assert.equal((await worker.fetch(request(), bindings)).status, 410);
    assert.equal(queries.length, 0);
  } finally {
    sqlite.close();
  }
});

test("rejects malformed and oversized bodies without querying D1", async () => {
  const { worker, bindings, queries, sqlite } = await fixture();
  try {
    await Promise.all(
      [
        {},
        { apply: "true" },
        { apply: true, extra: content },
        { apply: false, large: "x".repeat(300) },
        null,
      ].map(async (value) => {
        assert.equal((await worker.fetch(request(value), bindings)).status, 400);
      }),
    );
    assert.equal(queries.length, 0);
  } finally {
    sqlite.close();
  }
});

test("dry-run validates every table without writes or plaintext, key and authorization disclosure", async (context) => {
  const logs: unknown[][] = [];
  for (const method of ["log", "error", "warn", "info", "debug"] as const)
    context.mock.method(console, method, (...args: unknown[]) => {
      logs.push(args);
    });
  const { worker, bindings, queries, sqlite, payload } = await fixture();
  try {
    const result = await worker.fetch(request(), bindings);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    const serialized = await result.text();
    const response = JSON.parse(serialized);
    assert.equal(response.status, "validated");
    assert.equal(Object.keys(response.counts).length, 4);
    assert.equal(
      queries.some((query) => query.startsWith("UPDATE")),
      false,
    );
    assert.equal(sqlite.prepare("SELECT payload FROM cv_document").get()?.payload, payload);
    for (const value of [content, key, token, payload, "private-owner"])
      assert.equal(serialized.includes(value), false);
    assert.deepEqual(logs, []);
  } finally {
    sqlite.close();
  }
});

test("apply preserves each original encryption key, revisions and the existing published snapshot", async () => {
  const { worker, bindings, cipher, sqlite } = await fixture();
  try {
    const result = await worker.fetch(request({ apply: true }), bindings);
    assert.equal(result.status, 200);
    const response = (await result.json()) as { status: string; applied: number };
    assert.equal(response.status, "applied");
    assert.equal(response.applied, 4);
    const current = sqlite.prepare("SELECT payload,revision FROM cv_document").get();
    assert.equal(current?.revision, 7);
    assert.equal(encryptedCvDocumentKeyId(String(current?.payload)), "v1");
    assert.equal(
      parseCvDocument(
        JSON.parse(await cipher.decrypt(String(current?.payload), "private-owner", 1)),
      ).profile?.displayName,
      content,
    );
    const published = sqlite
      .prepare("SELECT payload,document_revision,public_url_enabled,share_token FROM public_cv")
      .get();
    assert.equal(
      parseCvDocument(JSON.parse(String(published?.payload))).profile?.displayName,
      "Public snapshot",
    );
    assert.equal(published?.document_revision, 5);
    assert.equal(published?.public_url_enabled, 0);
    assert.equal(published?.share_token, "a".repeat(22));
  } finally {
    sqlite.close();
  }
});

test("a newer concurrent write fails CAS with a generic response and remains untouched", async () => {
  const { worker, bindings, cipher, sqlite, setBeforeQuery } = await fixture();
  const latest = await cipher.encrypt(
    JSON.stringify({ ...createEmptyCvDocument(), profile: { displayName: "Newest private edit" } }),
    "private-owner",
    1,
  );
  try {
    setBeforeQuery((query) => {
      if (query.startsWith("UPDATE cv_document SET"))
        sqlite.prepare("UPDATE cv_document SET payload=?, revision=8").run(latest);
    });
    const result = await worker.fetch(request({ apply: true }), bindings);
    assert.equal(result.status, 500);
    assert.deepEqual(await result.json(), { error: "Migration failed" });
    assert.equal(sqlite.prepare("SELECT payload FROM cv_document").get()?.payload, latest);
  } finally {
    sqlite.close();
  }
});

test("checks the same absolute expiry again before every write", async () => {
  const { worker, bindings, sqlite, queries, payload, setClock, setBeforeQuery } = await fixture();
  try {
    setBeforeQuery((query) => {
      if (query.includes("FROM public_cv")) setClock(expiresAt);
    });
    const result = await worker.fetch(request({ apply: true }), bindings);
    assert.equal(result.status, 410);
    assert.equal(
      queries.some((query) => query.startsWith("UPDATE")),
      false,
    );
    assert.equal(sqlite.prepare("SELECT payload FROM cv_document").get()?.payload, payload);
  } finally {
    sqlite.close();
  }
});

test("stops subsequent writes when the absolute deadline passes during an update", async () => {
  const { worker, bindings, sqlite, queries, payload, setClock, setBeforeQuery } = await fixture();
  try {
    setBeforeQuery((query) => {
      if (query.startsWith("UPDATE cv_document SET")) setClock(expiresAt);
    });
    const result = await worker.fetch(request({ apply: true }), bindings);
    assert.equal(result.status, 410);
    assert.equal(queries.filter((query) => query.startsWith("UPDATE")).length, 1);
    assert.notEqual(sqlite.prepare("SELECT payload FROM cv_document").get()?.payload, payload);
    assert.equal(
      sqlite.prepare("SELECT payload FROM cv_document_revision").get()?.payload,
      payload,
    );
  } finally {
    sqlite.close();
  }
});
