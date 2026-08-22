import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { isbot } from "isbot";
import { isValidUsername, normalizeUsername } from "@working-cv/username";
import { getAuth } from "./auth";
import { getDb, type Database } from "./db";
import { cvViewDaily, cvViewVisitor, publicCv, user } from "./db/schema";
import { parseServerEnv, type ServerBindings } from "./env";

const VIEW_ROUTE = "/api/cv-views";
const MAX_BODY_SIZE = 512;
/** Visitor hashes only exist to de-duplicate a single day, plus a grace day for clock skew. */
const VISITOR_RETENTION_DAYS = 2;
/** Salted so that a hash cannot be brute-forced back to an IP across the 2^32 IPv4 space. */
const SALT_PURPOSE = "working-cv:cv-view-visitor-salt:";

export interface CvViewDay {
  day: string;
  uniques: number;
  views: number;
}

interface ViewSession {
  user: { id: string };
}

interface RecordViewInput {
  day: string;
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

    const day = utcDay(now());
    const ip = request.headers.get("cf-connecting-ip") ?? "";
    await recordView({
      day,
      userId: ownerId,
      visitorHash: await visitorHash({ day, ip, userAgent, userId: ownerId }),
    });
    return accepted;
  };
}

/**
 * Counts a view against the daily aggregate. A repeat visit on the same day
 * still counts as a view but not as a unique visitor.
 */
export async function recordCvView(db: Database, { day, userId, visitorHash }: RecordViewInput) {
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

  const cutoff = new Date(`${day}T00:00:00.000Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - VISITOR_RETENTION_DAYS);
  await db.delete(cvViewVisitor).where(lt(cvViewVisitor.day, utcDay(cutoff)));
}

export async function loadCvViewDays(
  db: Database,
  userId: string,
  since: string,
): Promise<CvViewDay[]> {
  return db
    .select({ day: cvViewDaily.day, uniques: cvViewDaily.uniques, views: cvViewDaily.views })
    .from(cvViewDaily)
    .where(and(eq(cvViewDaily.userId, userId), gte(cvViewDaily.day, since)))
    .orderBy(desc(cvViewDaily.day));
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
