import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { getDb } from "./db";
import {
  loadCvViewBreakdown,
  loadCvViewDays,
  loadCvViewHours,
  loadCvViewWindowUniques,
  pruneCvViewRetention,
  recordCvView,
} from "./cv-views";

const connections: DatabaseSync[] = [];
afterEach(() => {
  connections.splice(0).forEach((db) => db.close());
});
function database() {
  const sqlite = new DatabaseSync(":memory:");
  connections.push(sqlite);
  const migrations = new URL("../drizzle/", import.meta.url);
  readdirSync(migrations)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .forEach((name) => sqlite.exec(readFileSync(new URL(name, migrations), "utf8")));
  sqlite.exec(
    "INSERT INTO user(id,name,email,email_verified) VALUES ('owner','Owner','owner@example.com',1),('other','Other','other@example.com',1)",
  );
  function prepare(query: string) {
    let values: SQLInputValue[] = [];
    const statement = {
      bind(...params: SQLInputValue[]) {
        values = params;
        return statement;
      },
      async all() {
        return { results: sqlite.prepare(query).all(...values), success: true, meta: {} };
      },
      async raw() {
        return (await statement.all()).results.map((row) => Object.values(row));
      },
      async run() {
        sqlite.prepare(query).run(...values);
        return { success: true, results: [], meta: {} };
      },
    };
    return statement;
  }
  const binding: D1Database = Object.assign(Object.create(null), {
    prepare,
    async batch(statements: ReturnType<typeof prepare>[]) {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) {
          // eslint-disable-next-line no-await-in-loop -- D1 batches execute statements in order.
          results.push(await statement.all());
        }
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  });
  return { db: getDb(binding), sqlite };
}
const view = {
  day: "2026-09-21",
  hour: "2026-09-21T10",
  userId: "owner",
  visitorHash: "hash-a",
  dimensions: { source: "linkedin.com", device: "desktop", browser: "Chrome" },
};

describe("view storage contracts", () => {
  it("counts repeats as views, deduplicates within buckets, and isolates owners and periods", async () => {
    const { db } = database();
    await recordCvView(db, view);
    await recordCvView(db, view);
    await recordCvView(db, { ...view, hour: "2026-09-21T11" });
    await recordCvView(db, { ...view, userId: "other" });
    await recordCvView(db, {
      ...view,
      day: "2026-09-15",
      hour: "2026-09-15T10",
      visitorHash: "hash-b",
    });
    expect(await loadCvViewDays(db, "owner", "2026-09-21", "2026-09-21")).toEqual([
      { day: view.day, uniques: 1, views: 3 },
    ]);
    expect(await loadCvViewHours(db, "owner", "2026-09-21T11")).toEqual([
      { hour: "2026-09-21T11", uniques: 1, views: 1 },
    ]);
    expect(await loadCvViewWindowUniques(db, "owner", "2026-09-21T10")).toBe(1);
    expect(
      (await loadCvViewBreakdown(db, "owner", "2026-09-21", "2026-09-21")).map((row) => row.views),
    ).toEqual([3, 3, 3]);
    expect(
      (await loadCvViewBreakdown(db, "owner", "2026-09-21T11", "2026-09-21T11")).map(
        (row) => row.views,
      ),
    ).toEqual([1, 1, 1]);
    expect(
      (await loadCvViewBreakdown(db, "owner", "2026-09-15", "2026-09-21")).map((row) => row.views),
    ).toEqual([4, 4, 4]);
  });
  it("rolls back all counters and deduplication keys when one write fails", async () => {
    const { db, sqlite } = database();
    sqlite.exec(
      "CREATE TRIGGER fail_breakdown BEFORE INSERT ON cv_view_breakdown BEGIN SELECT RAISE(ABORT, 'write failed'); END",
    );
    await expect(recordCvView(db, view)).rejects.toThrow("write failed");
    for (const table of [
      "cv_view_daily",
      "cv_view_hourly",
      "cv_view_visitor",
      "cv_view_visitor_hour",
      "cv_view_breakdown",
    ]) {
      expect(sqlite.prepare(`SELECT count(*) AS count FROM ${table}`).get()?.count).toBe(0);
    }
  });
  it("prunes detailed aggregates and visitor keys and cascades on account deletion", async () => {
    const { db, sqlite } = database();
    await recordCvView(db, view);
    await recordCvView(db, { ...view, day: "2025-01-01", hour: "2025-01-01T10" });
    await pruneCvViewRetention(db, new Date("2026-09-24T03:00:00Z"));
    expect(sqlite.prepare("SELECT count(*) AS count FROM cv_view_visitor_hour").get()?.count).toBe(
      0,
    );
    expect(await loadCvViewBreakdown(db, "owner", "2025-01-01", "2025-01-01")).toEqual([]);
    expect((await loadCvViewDays(db, "owner", "2025-01-01")).length).toBe(2);
    sqlite.exec("DELETE FROM user WHERE id = 'owner'");
    expect(sqlite.prepare("SELECT count(*) AS count FROM cv_view_breakdown").get()?.count).toBe(0);
  });
});
