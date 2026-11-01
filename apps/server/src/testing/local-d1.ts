import { createTestKv } from "./test-kv";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { getDb } from "../db";
import { createCvDocumentCipher } from "../cv-document-crypto";
import type { GraphQLContext } from "../graphql/context";

export function createLocalD1() {
  const sqlite = new DatabaseSync(":memory:");
  try {
    const directory = resolve(import.meta.dirname, "../../drizzle");
    const migrations = readdirSync(directory).filter((name) => name.endsWith(".sql"));
    migrations.sort();
    for (const file of migrations) {
      sqlite.exec(readFileSync(resolve(directory, file), "utf8"));
    }
  } catch (error) {
    sqlite.close();
    throw error;
  }
  function prepare(query: string, params: SQLInputValue[] = []): D1PreparedStatement {
    const statement = sqlite.prepare(query);
    const result = <T>(): D1Result<T> => {
      const results = statement.all(...params);
      const changes = sqlite.prepare("SELECT changes() AS changes").get()?.changes;
      return {
        success: true,
        results: results as T[],
        meta: {
          changes: Number(changes),
          duration: 0,
          last_row_id: 0,
          size_after: 0,
          rows_read: results.length,
          rows_written: Number(changes),
          changed_db: Boolean(changes),
        },
      };
    };
    function raw<T = unknown[]>(options: { columnNames: true }): Promise<[string[], ...T[]]>;
    function raw<T = unknown[]>(options?: { columnNames?: false }): Promise<T[]>;
    async function raw<T = unknown[]>(options?: {
      columnNames?: boolean;
    }): Promise<T[] | [string[], ...T[]]> {
      const rows = statement.all(...params).map((row) => Object.values(row)) as T[];
      return options?.columnNames
        ? [statement.columns().map((column) => column.name), ...rows]
        : rows;
    }
    return {
      bind: (...values: unknown[]) =>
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
            throw new Error("Unsupported SQLite binding");
          }),
        ),
      all: async <T>() => result<T>(),
      run: async <T>() => result<T>(),
      raw,
      first: async <T>(column?: string): Promise<T | null> => {
        const row = statement.get(...params);
        return (column ? (row?.[column] ?? null) : (row ?? null)) as T | null;
      },
    };
  }
  const binding: D1Database = {
    dump: async () => new ArrayBuffer(0),
    exec: async (query: string) => {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    withSession: () => ({
      prepare,
      batch: (statements) => binding.batch(statements),
      getBookmark: () => null,
    }),
    prepare,
    batch: async <T>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> => {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) {
          // eslint-disable-next-line no-await-in-loop -- D1 batches execute statements in order.
          results.push(await statement.all<T>());
        }
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return { binding, sqlite };
}

export async function createDocumentTestContext() {
  const database = createLocalD1();
  try {
    database.sqlite.exec(
      "INSERT INTO user (id,name,email,username) VALUES ('owner','Owner','owner@example.com','owner'), ('other','Other','other@example.com','other')",
    );
    const context: GraphQLContext = {
      bindings: { DB: database.binding, OAUTH_KV: createTestKv() },
      db: getDb(database.binding),
      userId: "owner",
      session: null,
      documentCipher: await createCvDocumentCipher({
        activeKeyId: "v1",
        keys: { v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
      }),
    };
    return { ...database, context };
  } catch (error) {
    database.sqlite.close();
    throw error;
  }
}
