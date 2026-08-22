import { constantTimeEqual, makeSignature } from "better-auth/crypto";
import { parseServerEnv, type ServerBindings } from "./env";

export const CURRENT_PRIVACY_VERSION = "2026-08-23";
export const CURRENT_TERMS_VERSION = "2026-08-23";

const ACCEPTANCE_MAX_AGE_SECONDS = 10 * 60;
const ACCEPTANCE_COOKIE_NAME = "working-cv-legal-acceptance";
const PRODUCTION_AUTH_ORIGIN = "https://api.working.cv";
const SUPPORTED_LOCALES = new Set(["en", "ja", "ko", "zh-Hans", "zh-Hant"]);

interface LegalAcceptance {
  acceptedAt: Date;
  age14Confirmed: true;
  locale: string;
  privacyVersion: string;
  termsVersion: string;
}

interface SerializedLegalAcceptance {
  acceptedAt: number;
  age14Confirmed: true;
  locale: string;
  privacyVersion: string;
  termsVersion: string;
}

function encode(value: string) {
  const bytes = new TextEncoder().encode(value);
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function decode(value: string) {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return new TextDecoder().decode(
    Uint8Array.from(atob(padded), (character) => character.charCodeAt(0)),
  );
}

function readCookie(headers: Headers, name: string) {
  const cookie = headers.get("cookie");
  if (!cookie) return null;
  for (const entry of cookie.split(";")) {
    const [key, ...value] = entry.trim().split("=");
    if (key === name) return value.join("=");
  }
  return null;
}

function isSerializedAcceptance(value: unknown): value is SerializedLegalAcceptance {
  if (!value || typeof value !== "object") return false;
  const acceptance = value as Record<string, unknown>;
  return (
    typeof acceptance.acceptedAt === "number" &&
    acceptance.age14Confirmed === true &&
    typeof acceptance.locale === "string" &&
    SUPPORTED_LOCALES.has(acceptance.locale) &&
    acceptance.privacyVersion === CURRENT_PRIVACY_VERSION &&
    acceptance.termsVersion === CURRENT_TERMS_VERSION
  );
}

export async function parseLegalAcceptance(
  headers: Headers,
  secret: string,
  now = Date.now(),
): Promise<LegalAcceptance | null> {
  const cookie = readCookie(headers, ACCEPTANCE_COOKIE_NAME);
  if (!cookie) return null;
  const separator = cookie.lastIndexOf(".");
  if (separator < 1) return null;

  const encodedPayload = cookie.slice(0, separator);
  const signature = cookie.slice(separator + 1);
  const expectedSignature = await makeSignature(encodedPayload, secret);
  if (!constantTimeEqual(signature, expectedSignature)) return null;

  try {
    const payload: unknown = JSON.parse(decode(encodedPayload));
    if (!isSerializedAcceptance(payload)) return null;
    if (payload.acceptedAt > now || now - payload.acceptedAt > ACCEPTANCE_MAX_AGE_SECONDS * 1000) {
      return null;
    }
    return { ...payload, acceptedAt: new Date(payload.acceptedAt) };
  } catch {
    return null;
  }
}

export function createLegalAcceptanceHandler(bindings: ServerBindings) {
  const env = parseServerEnv(bindings);
  const allowedOrigins = new Set(env.WEB_ORIGINS.split(",").map((origin) => origin.trim()));

  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }
    const origin = request.headers.get("origin");
    if (!origin || !allowedOrigins.has(origin)) {
      return new Response("Forbidden", { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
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

    const payload: SerializedLegalAcceptance = {
      acceptedAt: Date.now(),
      age14Confirmed: true,
      locale: confirmation.locale,
      privacyVersion: CURRENT_PRIVACY_VERSION,
      termsVersion: CURRENT_TERMS_VERSION,
    };
    const encodedPayload = encode(JSON.stringify(payload));
    const signature = await makeSignature(encodedPayload, env.BETTER_AUTH_SECRET);
    const attributes = [
      `${ACCEPTANCE_COOKIE_NAME}=${encodedPayload}.${signature}`,
      `Max-Age=${ACCEPTANCE_MAX_AGE_SECONDS}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
    ];
    if (new URL(env.BETTER_AUTH_URL).origin === PRODUCTION_AUTH_ORIGIN) {
      attributes.push("Domain=working.cv", "Secure");
    }
    return new Response(null, {
      headers: { "cache-control": "no-store", "set-cookie": attributes.join("; ") },
      status: 204,
    });
  };
}
