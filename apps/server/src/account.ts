import { eq } from "drizzle-orm";
import { getAuth } from "./auth";
import { avatarObjectKey } from "./avatar-shared";
import { createCvDocumentCipher } from "./cv-document-crypto";
import { getDb } from "./db";
import { account, cvDocument, legalAcceptance, publicCv, user } from "./db/schema";
import {
  cvDocumentKeyringFromEnv,
  parseServerEnv,
  requireAvatarBucket,
  requireDbBinding,
  type ServerBindings,
} from "./env";

const ACCOUNT_ROUTE = "/api/account";
const EXPORT_ROUTE = "/api/account/export";
const EXPORT_FILENAME = "working-cv-account-export.json";
const EXPORT_FORMAT = "working-cv-account-export";
const EXPORT_VERSION = 1;
const R2_BATCH_SIZE = 1000;

export interface AccountExport {
  account: {
    createdAt: Date;
    email: string;
    emailVerified: boolean;
    image: string | null;
    name: string;
    preferredLocale: string;
    updatedAt: Date;
    username: string | null;
  };
  authProviders: Array<{
    accountId: string;
    createdAt: Date;
    providerId: string;
    scope: string | null;
  }>;
  cvDocument: { payload: unknown } | null;
  exportedAt: string;
  format: typeof EXPORT_FORMAT;
  legalAcceptances: Array<{
    acceptedAt: Date;
    age14Confirmed: boolean;
    locale: string;
    privacyVersion: string;
    termsVersion: string;
  }>;
  publicCv: {
    discoverable: boolean;
    displayName: string | null;
    headline: string | null;
    location: string | null;
    payload: unknown;
  } | null;
  version: typeof EXPORT_VERSION;
}

interface AccountSession {
  user: { id: string };
}

interface AccountHandlerDependencies {
  deleteUserData: (userId: string) => Promise<void>;
  getSession: (headers: Headers) => Promise<AccountSession | null>;
  isAllowedOrigin: (origin: string | null) => boolean;
  loadAccountExport: (userId: string) => Promise<AccountExport | null>;
  revokeSessions: (headers: Headers) => Promise<Headers | null>;
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function methodNotAllowed(allow: string) {
  return new Response("Method Not Allowed", { status: 405, headers: { Allow: allow } });
}

/** Personal data leaves the service only as a private download, never through a shared cache. */
function privateHeaders(headers: Record<string, string> = {}) {
  return {
    "cache-control": "private, no-store",
    pragma: "no-cache",
    "x-content-type-options": "nosniff",
    ...headers,
  };
}

export function createAccountHandler({
  deleteUserData,
  getSession,
  isAllowedOrigin,
  loadAccountExport,
  revokeSessions,
}: AccountHandlerDependencies) {
  return async function handleAccount(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === EXPORT_ROUTE) {
      if (request.method !== "GET") return methodNotAllowed("GET");
      const session = await getSession(request.headers);
      if (!session) return jsonError("Authentication required", 401);
      const data = await loadAccountExport(session.user.id);
      if (!data) return jsonError("Account not found", 404);
      return new Response(JSON.stringify(data, null, 2), {
        headers: privateHeaders({
          "content-disposition": `attachment; filename="${EXPORT_FILENAME}"`,
          "content-type": "application/json; charset=utf-8",
        }),
      });
    }

    if (pathname !== ACCOUNT_ROUTE) return new Response("Not Found", { status: 404 });
    if (request.method !== "DELETE") return methodNotAllowed("DELETE");
    if (!isAllowedOrigin(request.headers.get("origin"))) {
      return new Response("Forbidden", { status: 403 });
    }

    const session = await getSession(request.headers);
    if (!session) return jsonError("Authentication required", 401);

    // Revoking first closes the window where another tab could recreate rows mid-deletion.
    const revokedHeaders = await revokeSessions(request.headers);
    await deleteUserData(session.user.id);

    const headers = new Headers(privateHeaders());
    for (const cookie of revokedHeaders?.getSetCookie() ?? []) {
      headers.append("set-cookie", cookie);
    }
    return new Response(null, { headers, status: 204 });
  };
}

function parsePayload(payload: string): unknown {
  try {
    return JSON.parse(payload);
  } catch {
    return payload;
  }
}

async function deleteObjectsByPrefix(
  bucket: Pick<R2Bucket, "delete" | "list">,
  prefix: string,
  cursor?: string,
): Promise<void> {
  const listed = await bucket.list({ cursor, limit: R2_BATCH_SIZE, prefix });
  if (listed.objects.length > 0) {
    await bucket.delete(listed.objects.map((object) => object.key));
  }
  if (listed.truncated) {
    await deleteObjectsByPrefix(bucket, prefix, listed.cursor);
  }
}

const accountCipherByDatabase = new WeakMap<
  D1Database,
  ReturnType<typeof createCvDocumentCipher>
>();

function getAccountCipher(bindings: ServerBindings) {
  const database = requireDbBinding(bindings.DB);
  const cached = accountCipherByDatabase.get(database);
  if (cached) return cached;
  const env = parseServerEnv(bindings);
  const cipher = createCvDocumentCipher(cvDocumentKeyringFromEnv(env));
  accountCipherByDatabase.set(database, cipher);
  return cipher;
}

export async function deleteRuntimeUserData(bindings: ServerBindings, userId: string) {
  const bucket = requireAvatarBucket(bindings.AVATARS);
  await deleteObjectsByPrefix(bucket, `cv-images/${userId}/`);
  await bucket.delete(avatarObjectKey(userId));
  await getDb(bindings.DB).delete(user).where(eq(user.id, userId));
}

export async function loadRuntimeAccountExport(
  bindings: ServerBindings,
  userId: string,
): Promise<AccountExport | null> {
  const database = getDb(bindings.DB);
  const [owner] = await database.select().from(user).where(eq(user.id, userId)).limit(1);
  if (!owner) return null;

  const [providers, storedDocument, snapshot, acceptances] = await Promise.all([
    database
      .select({
        accountId: account.accountId,
        createdAt: account.createdAt,
        providerId: account.providerId,
        scope: account.scope,
      })
      .from(account)
      .where(eq(account.userId, userId)),
    database
      .select({ payload: cvDocument.payload, version: cvDocument.version })
      .from(cvDocument)
      .where(eq(cvDocument.userId, userId))
      .limit(1),
    database.select().from(publicCv).where(eq(publicCv.userId, userId)).limit(1),
    database
      .select({
        acceptedAt: legalAcceptance.acceptedAt,
        age14Confirmed: legalAcceptance.age14Confirmed,
        locale: legalAcceptance.locale,
        privacyVersion: legalAcceptance.privacyVersion,
        termsVersion: legalAcceptance.termsVersion,
      })
      .from(legalAcceptance)
      .where(eq(legalAcceptance.userId, userId)),
  ]);
  const stored = storedDocument[0];
  const publicSnapshot = snapshot[0];
  return {
    account: {
      createdAt: owner.createdAt,
      email: owner.email,
      emailVerified: owner.emailVerified,
      image: owner.image,
      name: owner.name,
      preferredLocale: owner.preferredLocale,
      updatedAt: owner.updatedAt,
      username: owner.username,
    },
    authProviders: providers,
    cvDocument: stored
      ? {
          payload: parsePayload(
            await (
              await getAccountCipher(bindings)
            ).decrypt(stored.payload, userId, stored.version),
          ),
        }
      : null,
    exportedAt: new Date().toISOString(),
    format: EXPORT_FORMAT,
    legalAcceptances: acceptances,
    publicCv: publicSnapshot
      ? {
          discoverable: publicSnapshot.discoverable,
          displayName: publicSnapshot.displayName,
          headline: publicSnapshot.headline,
          location: publicSnapshot.location,
          payload: parsePayload(publicSnapshot.payload),
        }
      : null,
    version: EXPORT_VERSION,
  };
}

export function createRuntimeAccountHandler(bindings: ServerBindings) {
  const env = parseServerEnv(bindings);
  const allowedOrigins = new Set(env.WEB_ORIGINS.split(",").map((origin) => origin.trim()));

  return createAccountHandler({
    deleteUserData: (userId) => deleteRuntimeUserData(bindings, userId),
    getSession: async (headers) => {
      const session = await (await getAuth(bindings)).api.getSession({ headers });
      return session ? { user: { id: session.user.id } } : null;
    },
    isAllowedOrigin: (origin) => Boolean(origin && allowedOrigins.has(origin)),
    loadAccountExport: (userId) => loadRuntimeAccountExport(bindings, userId),
    revokeSessions: async (headers) => {
      const auth = await getAuth(bindings);
      const { headers: responseHeaders } = await auth.api.revokeSessions({
        headers,
        returnHeaders: true,
      });
      return responseHeaders;
    },
  });
}

export { ACCOUNT_ROUTE, EXPORT_FILENAME, EXPORT_ROUTE };
