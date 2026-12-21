import { viewDimensions, type ViewDimensions } from "./cv-view-dimensions";
import { and, desc, eq, gte, isNull, lt, lte, sql } from "drizzle-orm";
import { isbot } from "isbot";
import { isValidUsername, normalizeUsername } from "@working-cv/username";
import { getAuth } from "~/auth/auth";
import { isAccountDeletionRecorded } from "~/account/deletion-ledger";
import { isShareToken } from "~/cv/share-token";
import { parseServerEnv, type ServerBindings } from "~/platform/env";
import { getDb, type Database } from "~/db/index";
import {
  cvViewBreakdown,
  cvViewDaily,
  cvViewHourly,
  cvViewSalt,
  cvViewVisitor,
  cvViewVisitorHour,
  publicCv,
  user,
} from "~/db/schema";

export const MAX_VIEW_STATS_DAYS = 365;
export const DEFAULT_VIEW_STATS_DAYS = 30;
const DEFAULT_VIEW_STATS_HOURS = 24;

export const MAX_VIEW_STATS_HOURS = 48;
const MAX_VIEW_SOURCES = 100;
const DEVICE_CATEGORY_COUNT = 4;
const BROWSER_CATEGORY_COUNT = 7;
export const MAX_VIEW_BREAKDOWN_ROWS =
  MAX_VIEW_SOURCES + 1 + DEVICE_CATEGORY_COUNT + BROWSER_CATEGORY_COUNT;

const VIEW_ROUTE = "/api/cv-views";
const MAX_BODY_SIZE = 512;

const VISITOR_RETENTION_DAYS = 2;

const HOURLY_RETENTION_DAYS = 3;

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

type ViewTarget = { username: string } | { shareToken: string };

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
  resolveOwnerId: (target: ViewTarget) => Promise<string | null>;
  visitorHash: (parts: {
    day: string;
    ip: string;
    userAgent: string;
    userId: string;
  }) => Promise<string>;
}

export function utcDay(now: Date) {
  return now.toISOString().slice(0, 10);
}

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

function isVerifiedBot(request: Request) {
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

async function readDailySalt(db: Database, day: string): Promise<string> {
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

    let payload: { username?: unknown; shareToken?: unknown; referrer?: unknown } | null;
    try {
      payload = JSON.parse(body);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    let target: ViewTarget;
    if (payload?.shareToken !== undefined) {
      if (payload.username !== undefined || !isShareToken(payload.shareToken))
        return new Response("Bad Request", { status: 400 });
      target = { shareToken: payload.shareToken };
    } else {
      const username = readUsername(payload?.username);
      if (!username) return new Response("Bad Request", { status: 400 });
      target = { username };
    }

    const accepted = new Response(null, { status: 204 });
    if (
      isPrefetch(request.headers) ||
      request.headers.get("dnt") === "1" ||
      request.headers.get("sec-gpc") === "1"
    )
      return accepted;

    const userAgent = request.headers.get("user-agent") ?? "";
    if (isBotRequest(userAgent) || isVerifiedBot(request)) return accepted;

    const ownerId = await resolveOwnerId(target);
    if (!ownerId) return accepted;

    const session = await getSession(request.headers);
    if (session?.user.id === ownerId) return accepted;

    const at = now();
    const day = utcDay(at);
    const ip = request.headers.get("cf-connecting-ip") ?? "";
    await recordView({
      day,
      dimensions: viewDimensions(userAgent, payload?.referrer, request.headers.get("origin")),
      hour: utcHour(at),
      userId: ownerId,
      visitorHash: await visitorHash({ day, ip, userAgent, userId: ownerId }),
    });
    return accepted;
  };
}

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
  const ranked = db
    .select({
      dimension: cvViewBreakdown.dimension,
      value: cvViewBreakdown.value,
      views: sql<number>`sum(${cvViewBreakdown.views})`.as("views"),
      rank: sql<number>`row_number() over (
        partition by ${cvViewBreakdown.dimension}
        order by ${cvViewBreakdown.value} = 'other', sum(${cvViewBreakdown.views}) desc, ${cvViewBreakdown.value}
      )`.as("rank"),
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
    .as("ranked");
  const value = sql<string>`case when ${ranked.dimension} = 'source' and ${ranked.rank} > ${MAX_VIEW_SOURCES} then 'other' else ${ranked.value} end`;
  const views = sql<number>`sum(${ranked.views})`;
  return db
    .select({ dimension: ranked.dimension, value, views })
    .from(ranked)
    .groupBy(ranked.dimension, value)
    .orderBy(desc(views), value);
}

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
  until: string,
): Promise<CvViewHour[]> {
  return db
    .select({ hour: cvViewHourly.hour, uniques: cvViewHourly.uniques, views: cvViewHourly.views })
    .from(cvViewHourly)
    .where(
      and(
        eq(cvViewHourly.userId, userId),
        gte(cvViewHourly.hour, since),
        lte(cvViewHourly.hour, until),
      ),
    )
    .orderBy(desc(cvViewHourly.hour));
}

export async function loadCvViewWindowUniques(
  db: Database,
  userId: string,
  since: string,
  until: string,
): Promise<number> {
  const [row] = await db
    .select({ uniques: sql<number>`count(distinct ${cvViewVisitorHour.visitorHash})` })
    .from(cvViewVisitorHour)
    .where(
      and(
        eq(cvViewVisitorHour.userId, userId),
        gte(cvViewVisitorHour.hour, since),
        lte(cvViewVisitorHour.hour, until),
      ),
    );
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
      return (await auth.api.getSession({
        headers,
        query: { disableRefresh: true },
      })) as ViewSession | null;
    },
    isAllowedOrigin: (origin) => origin !== null && allowed.has(origin),
    now: () => new Date(),
    recordView: (input) => recordCvView(db, input),
    resolveOwnerId: async (target) => {
      const [row] = await db
        .select({ id: user.id })
        .from(user)
        .innerJoin(publicCv, eq(publicCv.userId, user.id))
        .where(
          and(
            "shareToken" in target
              ? eq(publicCv.shareToken, target.shareToken)
              : and(eq(user.username, target.username), eq(publicCv.publicUrlEnabled, true)),
            isNull(user.deletionRequestedAt),
          ),
        )
        .limit(1);
      return row && !(await isAccountDeletionRecorded(bindings, row.id)) ? row.id : null;
    },
    visitorHash: (parts) => hasher(parts),
  });
}

export { VIEW_ROUTE };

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
    const from = start > to ? to : start;
    return { from: from < earliest ? earliest : from, to };
  }

  const span = Math.min(Math.max(input.days ?? DEFAULT_VIEW_STATS_DAYS, 1), MAX_VIEW_STATS_DAYS);
  return { from: shiftDay(today, -(span - 1)), to: today };
}

export function resolveViewStatsHours(
  hours: number | null | undefined,
  now: Date = new Date(),
): { hours: number; since: string } {
  const span = Math.min(Math.max(hours ?? DEFAULT_VIEW_STATS_HOURS, 1), MAX_VIEW_STATS_HOURS);
  const since = new Date(`${utcHour(now)}:00:00.000Z`);
  since.setUTCHours(since.getUTCHours() - (span - 1));
  return { hours: span, since: utcHour(since) };
}
