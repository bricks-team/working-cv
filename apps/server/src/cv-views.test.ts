import { describe, expect, it, vi } from "vitest";
import { getDb } from "./db";
import {
  createCvViewHandler,
  createVisitorHasher,
  pruneCvViewRetention,
  isBotRequest,
  isPrefetch,
  readUsername,
  resolveViewStatsHours,
  resolveViewStatsRange,
  utcDay,
  utcHour,
} from "./cv-views";

const ORIGIN = "https://www.working.cv";
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

function createHandler(overrides: Partial<Parameters<typeof createCvViewHandler>[0]> = {}) {
  const recordView = vi.fn<Parameters<typeof createCvViewHandler>[0]["recordView"]>(async () => {});
  const handler = createCvViewHandler({
    getSession: async () => null,
    isAllowedOrigin: (origin) => origin === ORIGIN,
    now: () => new Date("2026-08-22T09:00:00.000Z"),
    recordView,
    resolveOwnerId: async (username) => (username === "ada" ? "user-ada" : null),
    visitorHash: async ({ ip }) => `hash-${ip}`,
    ...overrides,
  });
  return { handler, recordView };
}

function viewRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://api.working.cv/api/cv-views", {
    body: JSON.stringify(body),
    headers: {
      "cf-connecting-ip": "203.0.113.5",
      origin: ORIGIN,
      "user-agent": BROWSER_UA,
      ...headers,
    },
    method: "POST",
  });
}

describe("view filters", () => {
  it("treats speculative loads as prefetch through both header spellings", () => {
    expect(isPrefetch(new Headers({ "sec-purpose": "prefetch;prerender" }))).toBe(true);
    expect(isPrefetch(new Headers({ purpose: "prefetch" }))).toBe(true);
    expect(isPrefetch(new Headers())).toBe(false);
  });

  it("rejects crawlers and blank user agents", () => {
    expect(isBotRequest("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBotRequest("")).toBe(true);
    expect(isBotRequest(BROWSER_UA)).toBe(false);
  });

  it("accepts only well formed usernames", () => {
    expect(readUsername("Ada")).toBe("ada");
    expect(readUsername("no")).toBeNull();
    expect(readUsername("bad name")).toBeNull();
    expect(readUsername(42)).toBeNull();
  });

  it("derives the day in UTC so owner and visitor agree on the boundary", () => {
    expect(utcDay(new Date("2026-08-22T23:59:59.000Z"))).toBe("2026-08-22");
  });
});

function testHasher() {
  const salts = new Map<string, string>();
  return createVisitorHasher((day) => {
    const existing = salts.get(day) ?? `salt-${day}-${salts.size}`;
    salts.set(day, existing);
    return Promise.resolve(existing);
  });
}

describe("visitor hashing", () => {
  it("produces a different identifier once the day rolls over", async () => {
    const hash = testHasher();
    const monday = await hash({
      day: "2026-08-22",
      ip: "203.0.113.5",
      userAgent: "ua",
      userId: "u",
    });
    const tuesday = await hash({
      day: "2026-08-23",
      ip: "203.0.113.5",
      userAgent: "ua",
      userId: "u",
    });

    expect(monday).not.toBe(tuesday);
  });

  it("separates visitors and never echoes the raw address", async () => {
    const hash = testHasher();
    const first = await hash({
      day: "2026-08-22",
      ip: "203.0.113.5",
      userAgent: "ua",
      userId: "u",
    });
    const second = await hash({
      day: "2026-08-22",
      ip: "203.0.113.6",
      userAgent: "ua",
      userId: "u",
    });

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(first).not.toContain("203.0.113.5");
  });

  it("scopes the identifier to the viewed profile", async () => {
    const hash = testHasher();
    const onAda = await hash({
      day: "2026-08-22",
      ip: "203.0.113.5",
      userAgent: "ua",
      userId: "ada",
    });
    const onGrace = await hash({
      day: "2026-08-22",
      ip: "203.0.113.5",
      userAgent: "ua",
      userId: "grace",
    });

    expect(onAda).not.toBe(onGrace);
  });
});

describe("view ingest", () => {
  it("records a view for a published profile", async () => {
    const { handler, recordView } = createHandler();

    const response = await handler(viewRequest({ username: "ada" }));

    expect(response.status).toBe(204);
    expect(recordView).toHaveBeenCalledWith({
      dimensions: { source: "direct", device: "desktop", browser: "Chrome" },
      day: "2026-08-22",
      hour: "2026-08-22T09",
      userId: "user-ada",
      visitorHash: "hash-203.0.113.5",
    });
  });

  it("rejects requests from an unknown origin", async () => {
    const { handler, recordView } = createHandler();

    const response = await handler(
      viewRequest({ username: "ada" }, { origin: "https://evil.test" }),
    );

    expect(response.status).toBe(403);
    expect(recordView).not.toHaveBeenCalled();
  });

  it("does not count prefetched pages", async () => {
    const { handler, recordView } = createHandler();

    const response = await handler(
      viewRequest({ username: "ada" }, { "sec-purpose": "prefetch;prerender" }),
    );

    expect(response.status).toBe(204);
    expect(recordView).not.toHaveBeenCalled();
  });

  it("does not count crawlers", async () => {
    const { handler, recordView } = createHandler();

    await handler(viewRequest({ username: "ada" }, { "user-agent": "Googlebot/2.1" }));

    expect(recordView).not.toHaveBeenCalled();
  });

  it("does not count the owner viewing their own profile", async () => {
    const { handler, recordView } = createHandler({
      getSession: async () => ({ user: { id: "user-ada" } }),
    });

    await handler(viewRequest({ username: "ada" }));

    expect(recordView).not.toHaveBeenCalled();
  });

  it("counts a signed in visitor who is not the owner", async () => {
    const { handler, recordView } = createHandler({
      getSession: async () => ({ user: { id: "user-grace" } }),
    });

    await handler(viewRequest({ username: "ada" }));

    expect(recordView).toHaveBeenCalledTimes(1);
  });

  it("does not count a profile that is not published", async () => {
    const { handler, recordView } = createHandler();

    await handler(viewRequest({ username: "nobody" }));

    expect(recordView).not.toHaveBeenCalled();
  });

  it("rejects malformed payloads", async () => {
    const { handler } = createHandler();

    await expect(handler(viewRequest({ username: "!!" })).then((r) => r.status)).resolves.toBe(400);
  });

  it("rejects methods other than POST", async () => {
    const { handler } = createHandler();

    const response = await handler(
      new Request("https://api.working.cv/api/cv-views", { method: "GET" }),
    );

    expect(response.status).toBe(405);
  });
});

describe("view stats range", () => {
  const now = new Date("2026-03-10T05:00:00.000Z");

  it("derives an inclusive window from a rolling day count", () => {
    expect(resolveViewStatsRange({ days: 1 }, now)).toEqual({
      from: "2026-03-10",
      to: "2026-03-10",
    });
    expect(resolveViewStatsRange({ days: 7 }, now)).toEqual({
      from: "2026-03-04",
      to: "2026-03-10",
    });
  });

  it("falls back to the default window when no argument is usable", () => {
    expect(resolveViewStatsRange({}, now)).toEqual({ from: "2026-02-09", to: "2026-03-10" });
    expect(resolveViewStatsRange({ days: 0 }, now)).toEqual({
      from: "2026-03-10",
      to: "2026-03-10",
    });
  });

  it("prefers an explicit range and repairs a reversed one", () => {
    expect(resolveViewStatsRange({ from: "2026-03-05", to: "2026-03-08" }, now)).toEqual({
      from: "2026-03-05",
      to: "2026-03-08",
    });
    expect(resolveViewStatsRange({ from: "2026-03-08", to: "2026-03-05" }, now)).toEqual({
      from: "2026-03-05",
      to: "2026-03-08",
    });
  });

  it("never reports days that have not happened yet", () => {
    expect(resolveViewStatsRange({ from: "2026-03-09", to: "2030-01-01" }, now)).toEqual({
      from: "2026-03-09",
      to: "2026-03-10",
    });
  });

  it("clamps a range that would scan more than a year of aggregates", () => {
    expect(resolveViewStatsRange({ from: "2000-01-01", to: "2026-03-10" }, now)).toEqual({
      from: "2025-03-11",
      to: "2026-03-10",
    });
    expect(resolveViewStatsRange({ days: 10_000 }, now).from).toBe("2025-03-11");
  });

  it("ignores a malformed boundary and uses the day count instead", () => {
    expect(resolveViewStatsRange({ days: 7, from: "2026-3-5", to: "2026-03-08" }, now)).toEqual({
      from: "2026-03-04",
      to: "2026-03-10",
    });
  });
});

describe("view stats rolling window", () => {
  const now = new Date("2026-03-10T05:41:00.000Z");

  it("keys the window by whole UTC hours", () => {
    expect(utcHour(now)).toBe("2026-03-10T05");
  });

  it("includes the current hour so the window reads as the last 24 hours", () => {
    expect(resolveViewStatsHours(24, now)).toEqual({ hours: 24, since: "2026-03-09T06" });
    expect(resolveViewStatsHours(1, now)).toEqual({ hours: 1, since: "2026-03-10T05" });
  });

  it("falls back to a day of hours and clamps an unreasonable span", () => {
    expect(resolveViewStatsHours(null, now).hours).toBe(24);
    expect(resolveViewStatsHours(0, now).hours).toBe(1);
    expect(resolveViewStatsHours(10_000, now).hours).toBe(48);
  });
});

describe("retention pruning", () => {
  function recordingDb() {
    const statements: { params: unknown[]; sql: string }[] = [];
    const binding: D1Database = Object.assign(Object.create(null), {
      prepare(sql: string) {
        const statement = {
          bind(...params: unknown[]) {
            statements.push({ params, sql });
            return statement;
          },
          async run() {
            return { meta: {}, results: [], success: true };
          },
        };
        return statement;
      },
    });
    return { db: getDb(binding), statements };
  }

  it("drops visitor keys and their salt together, and hourly rows a day later", async () => {
    const { db, statements } = recordingDb();
    await pruneCvViewRetention(db, new Date("2026-03-10T03:00:00.000Z"));

    const cutoffs = statements.map((statement) => ({
      cutoff: statement.params[0],
      table: /from "([a-z_]+)"/.exec(statement.sql)?.[1],
    }));
    expect(cutoffs).toEqual([
      { cutoff: "2026-03-08", table: "cv_view_visitor" },
      { cutoff: "2026-03-08", table: "cv_view_salt" },
      { cutoff: "2026-03-07T00", table: "cv_view_hourly" },
      { cutoff: "2026-03-08T00", table: "cv_view_visitor_hour" },
      { cutoff: "2026-03-07T00", table: "cv_view_breakdown" },
      { cutoff: "2025-03-10", table: "cv_view_breakdown" },
    ]);
  });

  it("cuts on the UTC day boundary rather than the run time", async () => {
    const early = recordingDb();
    await pruneCvViewRetention(early.db, new Date("2026-03-10T00:05:00.000Z"));
    const late = recordingDb();
    await pruneCvViewRetention(late.db, new Date("2026-03-10T23:55:00.000Z"));
    expect(early.statements.map((item) => item.params)).toEqual(
      late.statements.map((item) => item.params),
    );
  });
});

describe("ingest privacy boundary", () => {
  it.each<Record<string, string>>([{ dnt: "1" }, { "sec-gpc": "1" }])(
    "honors refusal on the server: %j",
    async (headers) => {
      const { handler, recordView } = createHandler();
      expect((await handler(viewRequest({ username: "ada" }, headers))).status).toBe(204);
      expect(recordView).not.toHaveBeenCalled();
    },
  );
  it("uses the page referrer, not the beacon's HTTP Referer", async () => {
    const { handler, recordView } = createHandler();
    await handler(
      viewRequest(
        { username: "ada", referrer: "https://www.linkedin.com" },
        { referer: "https://www.working.cv/ada", authorization: "Bearer private-token" },
      ),
    );
    expect(recordView.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        dimensions: { source: "linkedin.com", device: "desktop", browser: "Chrome" },
      }),
    );
    expect(JSON.stringify(recordView.mock.calls)).not.toContain("private-token");
  });
});
