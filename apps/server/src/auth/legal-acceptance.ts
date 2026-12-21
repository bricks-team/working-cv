import { and, eq } from "drizzle-orm";
import { getActiveSession } from "./auth";
import { getDb } from "~/db/index";
import { legalAcceptance } from "~/db/schema";
import { parseServerEnv, type ServerBindings } from "~/platform/env";

const CURRENT_PRIVACY_VERSION = "2026-09-26";
const CURRENT_TERMS_VERSION = "2026-08-23";
const SUPPORTED_LOCALES = new Set(["en", "ja", "ko", "zh-Hans", "zh-Hant"]);

export async function hasLegalAcceptance(bindings: ServerBindings, userId: string) {
  const [acceptance] = await getDb(bindings.DB)
    .select({ id: legalAcceptance.id })
    .from(legalAcceptance)
    .where(
      and(
        eq(legalAcceptance.userId, userId),
        eq(legalAcceptance.termsVersion, CURRENT_TERMS_VERSION),
        eq(legalAcceptance.privacyVersion, CURRENT_PRIVACY_VERSION),
        eq(legalAcceptance.age14Confirmed, true),
      ),
    )
    .limit(1);
  return Boolean(acceptance);
}

export function createLegalAcceptanceHandler(bindings: ServerBindings) {
  const allowedOrigins = new Set(
    parseServerEnv(bindings)
      .WEB_ORIGINS.split(",")
      .map((origin) => origin.trim()),
  );

  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }
    const origin = request.headers.get("origin");
    if (!origin || !allowedOrigins.has(origin)) {
      return new Response("Forbidden", { status: 403 });
    }
    const session = await getActiveSession(bindings, request.headers);
    if (!session) return new Response("Unauthorized", { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return new Response("Bad Request", { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return new Response("Bad Request", { status: 400 });
    }
    const confirmation = body as Record<string, unknown>;
    if (
      confirmation.age14Confirmed !== true ||
      confirmation.privacyAcknowledged !== true ||
      confirmation.termsAccepted !== true ||
      typeof confirmation.locale !== "string" ||
      !SUPPORTED_LOCALES.has(confirmation.locale)
    ) {
      return new Response("Bad Request", { status: 400 });
    }

    await getDb(bindings.DB)
      .insert(legalAcceptance)
      .values({
        id: crypto.randomUUID(),
        userId: session.user.id,
        acceptedAt: new Date(),
        age14Confirmed: true,
        locale: confirmation.locale,
        privacyVersion: CURRENT_PRIVACY_VERSION,
        termsVersion: CURRENT_TERMS_VERSION,
      })
      .onConflictDoNothing();
    return new Response(null, { headers: { "cache-control": "no-store" }, status: 204 });
  };
}
