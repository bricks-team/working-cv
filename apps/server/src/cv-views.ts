import { viewDimensions, type ViewDimensions } from "./cv-view-dimensions";
import { and, desc, eq, gte, lt, lte, sql } from "drizzle-orm";
import { isbot } from "isbot";
import { isValidUsername, normalizeUsername } from "@working-cv/username";
import { getAuth } from "./auth";
import { getDb, type Database } from "./db";
import {
  cvViewBreakdown,
  cvViewDaily,
  cvViewHourly,
  cvViewSalt,
  cvViewVisitor,
  cvViewVisitorHour,
  publicCv,
  user,
} from "./db/schema";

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
const SALT_BYTES = 32;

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
  dimensions: ViewDimensions;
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

/**
 * Cloudflare labels crawlers it has verified itself, which catches well-behaved
 * agents that a user agent list has not caught up with yet.
 */
export function isVerifiedBot(request: Request) {
  const cf = (request as Request & { cf?: Record<string, unknown> }).cf;
  if (!cf) return false;
  if (typeof cf.verifiedBotCategory === "string" && cf.verifiedBotCategory.trim().length > 0) {
    return true;
  }
  const management = cf.botManagement as { verifiedBot?: unknown } | undefined;
  return management?.verifiedBot === true;
}

export function readUsername(value: unknown) {
  if (typeof value !== "string" || !isValidUsername(value)) return null;
  return normalizeUsername(value);
}

function toHex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return toHex(new Uint8Array(digest));
}

/**
 * Reads the salt for a UTC day, creating it once on first use. The insert is
 * conditional so concurrent requests agree on a single salt for the day.
 */
export async function readDailySalt(db: Database, day: string): Promise<string> {
  const candidate = toHex(crypto.getRandomValues(new Uint8Array(SALT_BYTES)));
  const [created] = await db
    .insert(cvViewSalt)
    .values({ day, salt: candidate })
    .onConflictDoNothing()
    .returning({ salt: cvViewSalt.salt });
  if (created) return created.salt;
  const [row] = await db
    .select({ salt: cvViewSalt.salt })
    .from(cvViewSalt)
    .where(eq(cvViewSalt.day, day))
    .limit(1);
  if (!row) throw new Error("Missing daily view salt");
  return row.salt;
}

/**
 * Derives a per-day visitor identifier. The salt is random, scoped to one day
 * and deleted with the rows it protects, so a past hash cannot be recomputed
 * from an IP address even by someone holding every other secret. Including the
 * owner id keeps the same visitor from correlating across two CVs.
 */
export function createVisitorHasher(readSalt: (day: string) => Promise<string>) {
  const cache = new Map<string, Promise<string>>();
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
    let pending = cache.get(day);
    if (!pending) {
      pending = readSalt(day).catch((error: unknown) => {
        cache.delete(day);
        throw error;
      });
      cache.clear();
      cache.set(day, pending);
    }
    const salt = await pending;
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
    if (
      isPrefetch(request.headers) ||
      request.headers.get("dnt") === "1" ||
      request.headers.get("sec-gpc") === "1"
    )
      return accepted;

    const userAgent = request.headers.get("user-agent") ?? "";
    if (isBotRequest(userAgent) || isVerifiedBot(request)) return accepted;

    const ownerId = await resolveOwnerId(username);
    if (!ownerId) return accepted;

    const session = await getSession(request.headers);
    if (session?.user.id === ownerId) return accepted;

    const at = now();
    const day = utcDay(at);
    const ip = request.headers.get("cf-connecting-ip") ?? "";
    await recordView({
      day,
      dimensions: viewDimensions(
        userAgent,
        (payload as { referrer?: unknown }).referrer,
        request.headers.get("origin"),
      ),
      hour: utcHour(at),
      userId: ownerId,
      visitorHash: await visitorHash({ day, ip, userAgent, userId: ownerId }),
    });
    return accepted;
  };
}

/**
 * Counts a view against the daily and hourly aggregates. A repeat visit still
 * counts as a view, but as a unique visitor only once per bucket: once a day
 * for the daily row and once an hour for the hourly row.
 */
export async function recordCvView(
  db: Database,
  { day, hour, userId, visitorHash, dimensions }: RecordViewInput,
) {
  const newDay = sql<number>`not exists (select 1 from ${cvViewVisitor} where ${cvViewVisitor.userId} = ${userId} and ${cvViewVisitor.day} = ${day} and ${cvViewVisitor.visitorHash} = ${visitorHash})`;
  const newHour = sql<number>`not exists (select 1 from ${cvViewVisitorHour} where ${cvViewVisitorHour.userId} = ${userId} and ${cvViewVisitorHour.hour} = ${hour} and ${cvViewVisitorHour.visitorHash} = ${visitorHash})`;
  await db.batch([
    db
      .insert(cvViewDaily)
      .values({ day, userId, views: 1, uniques: newDay })
      .onConflictDoUpdate({
        target: [cvViewDaily.userId, cvViewDaily.day],
        set: {
          views: sql`${cvViewDaily.views} + 1`,
          uniques: sql`${cvViewDaily.uniques} + ${newDay}`,
        },
      }),
    db
      .insert(cvViewHourly)
      .values({ hour, userId, views: 1, uniques: newHour })
      .onConflictDoUpdate({
        target: [cvViewHourly.userId, cvViewHourly.hour],
        set: {
          views: sql`${cvViewHourly.views} + 1`,
          uniques: sql`${cvViewHourly.uniques} + ${newHour}`,
        },
      }),
    db.insert(cvViewVisitor).values({ day, userId, visitorHash }).onConflictDoNothing(),
    db.insert(cvViewVisitorHour).values({ hour, userId, visitorHash }).onConflictDoNothing(),
    ...(["source", "device", "browser"] as const).flatMap((dimension) =>
      [day, hour].map((bucket) =>
        db
          .insert(cvViewBreakdown)
          .values({ bucket, dimension, value: dimensions[dimension], userId, views: 1 })
          .onConflictDoUpdate({
            target: [
              cvViewBreakdown.userId,
              cvViewBreakdown.bucket,
              cvViewBreakdown.dimension,
              cvViewBreakdown.value,
            ],
            set: { views: sql`${cvViewBreakdown.views} + 1` },
          }),
      ),
    ),
  ]);
}

export interface CvViewBreakdownRow {
  dimension: "source" | "device" | "browser";
  value: string;
  views: number;
}

export async function loadCvViewBreakdown(
  db: Database,
  userId: string,
  from: string,
  to: string,
): Promise<CvViewBreakdownRow[]> {
  return db
    .select({
      dimension: cvViewBreakdown.dimension,
      value: cvViewBreakdown.value,
      views: sql<number>`sum(${cvViewBreakdown.views})`,
    })
    .from(cvViewBreakdown)
    .where(
      and(
        eq(cvViewBreakdown.userId, userId),
        gte(cvViewBreakdown.bucket, from),
        lte(cvViewBreakdown.bucket, to),
        sql`length(${cvViewBreakdown.bucket}) = ${from.length}`,
      ),
    )
    .groupBy(cvViewBreakdown.dimension, cvViewBreakdown.value)
    .orderBy(desc(sql`sum(${cvViewBreakdown.views})`), cvViewBreakdown.value)
    .limit(100);
}

/**
 * Deletes the short lived de-duplication rows once their retention window has
 * passed. A scheduled trigger owns this so the published retention holds even
 * while no CV is being viewed.
 */
export async function pruneCvViewRetention(db: Database, now: Date): Promise<void> {
  const midnight = new Date(`${utcDay(now)}T00:00:00.000Z`);

  const visitorCutoff = new Date(midnight);
  visitorCutoff.setUTCDate(visitorCutoff.getUTCDate() - VISITOR_RETENTION_DAYS);
  await db.delete(cvViewVisitor).where(lt(cvViewVisitor.day, utcDay(visitorCutoff)));
  await db.delete(cvViewSalt).where(lt(cvViewSalt.day, utcDay(visitorCutoff)));

  const hourlyCutoff = new Date(midnight);
  hourlyCutoff.setUTCDate(hourlyCutoff.getUTCDate() - HOURLY_RETENTION_DAYS);
  await db.delete(cvViewHourly).where(lt(cvViewHourly.hour, utcHour(hourlyCutoff)));
  await db.delete(cvViewVisitorHour).where(lt(cvViewVisitorHour.hour, utcHour(visitorCutoff)));
  await db
    .delete(cvViewBreakdown)
    .where(
      and(
        sql`length(${cvViewBreakdown.bucket}) = 13`,
        lt(cvViewBreakdown.bucket, utcHour(hourlyCutoff)),
      ),
    );
  const breakdownCutoff = new Date(midnight);
  breakdownCutoff.setUTCDate(breakdownCutoff.getUTCDate() - MAX_VIEW_STATS_DAYS);
  await db.delete(cvViewBreakdown).where(lt(cvViewBreakdown.bucket, utcDay(breakdownCutoff)));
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

/**
 * Distinct visitors across a rolling window. Hourly buckets cannot be summed
 * because one visitor may appear in several of them, so the window is counted
 * over the visitor rows themselves. Identifiers are re-salted every UTC day, so
 * a window that spans midnight counts a returning visitor once per day.
 */
export async function loadCvViewWindowUniques(
  db: Database,
  userId: string,
  since: string,
): Promise<number> {
  const [row] = await db
    .select({ uniques: sql<number>`count(distinct ${cvViewVisitorHour.visitorHash})` })
    .from(cvViewVisitorHour)
    .where(and(eq(cvViewVisitorHour.userId, userId), gte(cvViewVisitorHour.hour, since)));
  return row?.uniques ?? 0;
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
  const hasher = createVisitorHasher((day) => readDailySalt(db, day));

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
    visitorHash: (parts) => hasher(parts),
  });
}

export { VIEW_ROUTE, VISITOR_RETENTION_DAYS };

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(value: string | null | undefined): string | null {
  if (typeof value !== "string" || !DAY_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || utcDay(parsed) !== value ? null : value;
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
    return { from: start > to ? to : start < earliest ? earliest : start, to };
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
