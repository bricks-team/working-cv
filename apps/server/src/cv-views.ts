import { and, desc, eq, gte, lt, lte, sql } from "drizzle-orm";
import { isbot } from "isbot";
import { isValidUsername, normalizeUsername } from "@working-cv/username";
import { getAuth } from "./auth";
import { getDb, type Database } from "./db";
import { cvViewDaily, cvViewHourly, cvViewVisitor, publicCv, user } from "./db/schema";

export const MAX_VIEW_STATS_DAYS = 365;
export const DEFAULT_VIEW_STATS_DAYS = 30;
export const DEFAULT_VIEW_STATS_HOURS = 24;
/** Hourly buckets only back the rolling recent window, so they expire quickly. */
export const MAX_VIEW_STATS_HOURS = 48;
import { parseServerEnv, type ServerBindings } from "./env";

const VIEW_ROUTE = "/api/cv-views";
const MAX_BODY_SIZE = 512;
/** Visitor hashes only exist to de-duplicate a single day, plus a grace day for clock skew. */
const VISITOR_RETENTION_DAYS = 2;
/** Hourly buckets cover the rolling window plus a grace day, then they are pruned. */
const HOURLY_RETENTION_DAYS = 3;
/** Salted so that a hash cannot be brute-forced back to an IP across the 2^32 IPv4 space. */
const SALT_PURPOSE = "working-cv:cv-view-visitor-salt:";

export interface CvViewDay {
  day: string;
  uniques: number;
  views: number;
}

export interface CvViewHour {
  hour: string;
  uniques: number;
  views: number;
}

interface ViewSession {
  user: { id: string };
}

interface RecordViewInput {
  day: string;
  hour: string;
  userId: string;
  visitorHash: string;
}

interface CvViewHandlerDependencies {
  getSession: (headers: Headers) => Promise<ViewSession | null>;
  isAllowedOrigin: (origin: string | null) => boolean;
  now: () => Date;
  recordView: (input: RecordViewInput) => Promise<void>;
  resolveOwnerId: (username: string) => Promise<string | null>;
  visitorHash: (parts: {
    day: string;
    ip: string;
    userAgent: string;
    userId: string;
  }) => Promise<string>;
}

/** UTC keeps a day boundary that every visitor and the owner agree on. */
export function utcDay(now: Date) {
  return now.toISOString().slice(0, 10);
}

/** The rolling window reads whole UTC hours, keyed as `YYYY-MM-DDTHH`. */
export function utcHour(now: Date) {
  return now.toISOString().slice(0, 13);
}

export function isPrefetch(headers: Headers) {
  const purpose = `${headers.get("sec-purpose") ?? ""} ${headers.get("purpose") ?? ""}`;
  return purpose.toLowerCase().includes("prefetch");
}

export function isBotRequest(userAgent: string) {
  return userAgent.trim().length === 0 || isbot(userAgent);
}

export function readUsername(value: unknown) {
  if (typeof value !== "string" || !isValidUsername(value)) return null;
  return normalizeUsername(value);
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Derives a per-day visitor identifier. The salt changes every day and is never
 * stored, so yesterday's hashes cannot be recomputed to follow a visitor over time.
 */
export async function createVisitorHasher(secret: string) {
  return async ({
    day,
    ip,
    userAgent,
    userId,
  }: {
    day: string;
    ip: string;
    userAgent: string;
    userId: string;
  }) => {
    const salt = await sha256Hex(`${SALT_PURPOSE}${secret}:${day}`);
    return sha256Hex(`${salt}:${ip}:${userAgent}:${userId}`);
  };
}

export function createCvViewHandler({
  getSession,
  isAllowedOrigin,
  now,
  recordView,
  resolveOwnerId,
  visitorHash,
}: CvViewHandlerDependencies) {
  return async function handleCvView(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
    }
    if (!isAllowedOrigin(request.headers.get("origin"))) {
      return new Response("Forbidden", { status: 403 });
    }

    const body = await request.text();
    if (body.length > MAX_BODY_SIZE) return new Response("Payload Too Large", { status: 413 });

    let payload: unknown;
    try {
      payload = JSON.parse(body);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    const username = readUsername((payload as { username?: unknown })?.username);
    if (!username) return new Response("Bad Request", { status: 400 });

    // Accepted but not counted, so a caller cannot probe which filter rejected it.
    const accepted = new Response(null, { status: 204 });
    if (isPrefetch(request.headers)) return accepted;

    const userAgent = request.headers.get("user-agent") ?? "";
    if (isBotRequest(userAgent)) return accepted;

    const ownerId = await resolveOwnerId(username);
    if (!ownerId) return accepted;

    const session = await getSession(request.headers);
    if (session?.user.id === ownerId) return accepted;

    const at = now();
    const day = utcDay(at);
    const ip = request.headers.get("cf-connecting-ip") ?? "";
    await recordView({
      day,
      hour: utcHour(at),
      userId: ownerId,
      visitorHash: await visitorHash({ day, ip, userAgent, userId: ownerId }),
    });
    return accepted;
  };
}

/**
 * Counts a view against the daily and hourly aggregates. A repeat visit on the
 * same day still counts as a view but not as a unique visitor.
 */
export async function recordCvView(
  db: Database,
  { day, hour, userId, visitorHash }: RecordViewInput,
) {
  const inserted = await db
    .insert(cvViewVisitor)
    .values({ day, userId, visitorHash })
    .onConflictDoNothing()
    .returning({ visitorHash: cvViewVisitor.visitorHash });
  const isNewVisitor = inserted.length > 0;

  await db
    .insert(cvViewDaily)
    .values({ day, uniques: isNewVisitor ? 1 : 0, userId, views: 1 })
    .onConflictDoUpdate({
      target: [cvViewDaily.userId, cvViewDaily.day],
      set: {
        uniques: sql`${cvViewDaily.uniques} + ${isNewVisitor ? 1 : 0}`,
        views: sql`${cvViewDaily.views} + 1`,
      },
    });

  await db
    .insert(cvViewHourly)
    .values({ hour, uniques: isNewVisitor ? 1 : 0, userId, views: 1 })
    .onConflictDoUpdate({
      target: [cvViewHourly.userId, cvViewHourly.hour],
      set: {
        uniques: sql`${cvViewHourly.uniques} + ${isNewVisitor ? 1 : 0}`,
        views: sql`${cvViewHourly.views} + 1`,
      },
    });

  const cutoff = new Date(`${day}T00:00:00.000Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - VISITOR_RETENTION_DAYS);
  await db.delete(cvViewVisitor).where(lt(cvViewVisitor.day, utcDay(cutoff)));

  const hourlyCutoff = new Date(`${day}T00:00:00.000Z`);
  hourlyCutoff.setUTCDate(hourlyCutoff.getUTCDate() - HOURLY_RETENTION_DAYS);
  await db.delete(cvViewHourly).where(lt(cvViewHourly.hour, utcHour(hourlyCutoff)));
}

export async function loadCvViewDays(
  db: Database,
  userId: string,
  since: string,
  until?: string,
): Promise<CvViewDay[]> {
  return db
    .select({ day: cvViewDaily.day, uniques: cvViewDaily.uniques, views: cvViewDaily.views })
    .from(cvViewDaily)
    .where(
      and(
        eq(cvViewDaily.userId, userId),
        gte(cvViewDaily.day, since),
        until ? lte(cvViewDaily.day, until) : undefined,
      ),
    )
    .orderBy(desc(cvViewDaily.day));
}

export async function loadCvViewHours(
  db: Database,
  userId: string,
  since: string,
): Promise<CvViewHour[]> {
  return db
    .select({ hour: cvViewHourly.hour, uniques: cvViewHourly.uniques, views: cvViewHourly.views })
    .from(cvViewHourly)
    .where(and(eq(cvViewHourly.userId, userId), gte(cvViewHourly.hour, since)))
    .orderBy(desc(cvViewHourly.hour));
}

export async function loadCvViewTotal(db: Database, userId: string) {
  const [row] = await db
    .select({ views: sql<number>`coalesce(sum(${cvViewDaily.views}), 0)` })
    .from(cvViewDaily)
    .where(eq(cvViewDaily.userId, userId));
  return row?.views ?? 0;
}

export function createRuntimeCvViewHandler(bindings: ServerBindings) {
  const env = parseServerEnv(bindings);
  const db = getDb(bindings.DB);
  const allowed = new Set(
    env.WEB_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
  const hasherPromise = createVisitorHasher(env.BETTER_AUTH_SECRET);

  return createCvViewHandler({
    getSession: async (headers) => {
      const auth = await getAuth(bindings);
      return (await auth.api.getSession({ headers })) as ViewSession | null;
    },
    isAllowedOrigin: (origin) => origin !== null && allowed.has(origin),
    now: () => new Date(),
    recordView: (input) => recordCvView(db, input),
    resolveOwnerId: async (username) => {
      // Only published profiles are countable, matching what a visitor can actually see.
      const [row] = await db
        .select({ id: user.id })
        .from(user)
        .innerJoin(publicCv, eq(publicCv.userId, user.id))
        .where(eq(user.username, username))
        .limit(1);
      return row?.id ?? null;
    },
    visitorHash: async (parts) => (await hasherPromise)(parts),
  });
}

export { VIEW_ROUTE, VISITOR_RETENTION_DAYS };

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(value: string | null | undefined): string | null {
  if (typeof value !== "string" || !DAY_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : utcDay(parsed);
}

function shiftDay(day: string, offset: number): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return utcDay(date);
}

/**
 * Resolves the inclusive UTC day range a viewer asked for. An explicit
 * from/to pair wins over the rolling day count, and either way the span is
 * clamped so a single query can never scan more than a year of aggregates.
 */
export function resolveViewStatsRange(
  input: { days?: number | null; from?: string | null; to?: string | null },
  now: Date = new Date(),
): { from: string; to: string } {
  const today = utcDay(now);
  const requestedFrom = parseDay(input.from);
  const requestedTo = parseDay(input.to);

  if (requestedFrom && requestedTo) {
    const [start, end] =
      requestedFrom <= requestedTo ? [requestedFrom, requestedTo] : [requestedTo, requestedFrom];
    const to = end > today ? today : end;
    const earliest = shiftDay(to, -(MAX_VIEW_STATS_DAYS - 1));
    return { from: start < earliest ? earliest : start, to };
  }

  const span = Math.min(Math.max(input.days ?? DEFAULT_VIEW_STATS_DAYS, 1), MAX_VIEW_STATS_DAYS);
  return { from: shiftDay(today, -(span - 1)), to: today };
}

/**
 * Resolves the first UTC hour a rolling window covers. The window is inclusive
 * of the current partial hour, so 24 hours spans the current hour plus 23 past
 * ones, which is what a "last 24 hours" reading means to a visitor.
 */
export function resolveViewStatsHours(
  hours: number | null | undefined,
  now: Date = new Date(),
): { hours: number; since: string } {
  const span = Math.min(Math.max(hours ?? DEFAULT_VIEW_STATS_HOURS, 1), MAX_VIEW_STATS_HOURS);
  const since = new Date(`${utcHour(now)}:00:00.000Z`);
  since.setUTCHours(since.getUTCHours() - (span - 1));
  return { hours: span, since: utcHour(since) };
}
