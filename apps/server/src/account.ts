import { and, asc, eq, gt, isNotNull, sql } from "drizzle-orm";
import { getActiveSession, getAuth, revokeUserSessions } from "./auth";
import { avatarObjectKey } from "./avatar-shared";
import { createCvDocumentCipher } from "./cv-document-crypto";
import { getDb } from "./db";
import {
  account,
  cvDocument,
  cvDocumentRevision,
  cvVariant,
  legalAcceptance,
  publicCv,
  user,
} from "./db/schema";
import { revokeRuntimeOAuthGrants } from "./oauth-connections";
import { recordAccountDeletion } from "./account-deletion-ledger";
import { observeOperation } from "./operation-logging";
import {
  createRuntimeAccountBackupStream,
  createRuntimeAccountImageImportHandler,
  listAccountImages,
} from "./account-backup";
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
const EXPORT_VERSION = 2;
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
  cvDocument: { payload: unknown; revision: number; version: number } | null;
  exportedAt: string;
  format: typeof EXPORT_FORMAT;
  history: Array<{ revision: number; version: number; createdAt: Date; source: string }>;
  images: Array<{ id: string; size: number }>;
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
    version: number;
    documentRevision: number;
    publicUrlEnabled: boolean;
  } | null;
  version: typeof EXPORT_VERSION;
  savedVersions: Array<{
    id: string;
    name: string;
    locale: string;
    version: number;
    pdfOptions: string | null;
    updatedAt: Date;
  }>;
}

interface AccountSession {
  user: { id: string };
}

interface AccountHandlerDependencies {
  createExportBody?: (userId: string, data: AccountExport) => ReadableStream<Uint8Array>;
  deleteUserData: (userId: string) => Promise<AccountDeletionResult>;
  getSession: (headers: Headers) => Promise<AccountSession | null>;
  isAllowedOrigin: (origin: string | null) => boolean;
  loadAccountExport: (userId: string) => Promise<AccountExport | null>;
  clearSession: (headers: Headers) => Promise<Headers | null>;
  handleImageImport?: (request: Request) => Promise<Response>;
}

export interface AccountDeletionResult {
  status: "deleted" | "pending";
}

interface AccountDeletionDependencies {
  markRequested: (userId: string) => Promise<boolean>;
  recordDeletion: (userId: string) => Promise<void>;
  revokeSessions: (userId: string) => Promise<void>;
  revokeOAuthGrants: (userId: string) => Promise<void>;
  deleteMedia: (userId: string) => Promise<void>;
  deleteAccount: (userId: string) => Promise<void>;
}

/** The durable marker blocks access until every external cleanup step can be retried. */
export function createAccountDeletionService(dependencies: AccountDeletionDependencies) {
  return async (userId: string): Promise<AccountDeletionResult> => {
    if (!(await dependencies.markRequested(userId))) return { status: "deleted" };
    try {
      await dependencies.recordDeletion(userId);
      await dependencies.revokeSessions(userId);
      await dependencies.revokeOAuthGrants(userId);
      await dependencies.deleteMedia(userId);
      await dependencies.deleteAccount(userId);
      return { status: "deleted" };
    } catch {
      return { status: "pending" };
    }
  };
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
  createExportBody,
  deleteUserData,
  getSession,
  isAllowedOrigin,
  loadAccountExport,
  clearSession,
  handleImageImport,
}: AccountHandlerDependencies) {
  return async function handleAccount(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/account/import/images/")) {
      if (!isAllowedOrigin(request.headers.get("origin")))
        return new Response("Forbidden", { status: 403 });
      return handleImageImport
        ? handleImageImport(request)
        : new Response("Not Found", { status: 404 });
    }

    if (pathname === EXPORT_ROUTE) {
      if (request.method !== "GET") return methodNotAllowed("GET");
      const session = await getSession(request.headers);
      if (!session) return jsonError("Authentication required", 401);
      const data = await loadAccountExport(session.user.id);
      if (!data) return jsonError("Account not found", 404);
      return new Response(
        createExportBody?.(session.user.id, data) ?? JSON.stringify(data, null, 2),
        {
          headers: privateHeaders({
            "content-disposition": `attachment; filename="${EXPORT_FILENAME}"`,
            "content-type": "application/json; charset=utf-8",
          }),
        },
      );
    }

    if (pathname !== ACCOUNT_ROUTE) return new Response("Not Found", { status: 404 });
    if (request.method !== "DELETE") return methodNotAllowed("DELETE");
    if (!isAllowedOrigin(request.headers.get("origin"))) {
      return new Response("Forbidden", { status: 403 });
    }

    const session = await getSession(request.headers);
    if (!session) return jsonError("Authentication required", 401);

    const result = await deleteUserData(session.user.id);
    const revokedHeaders = await clearSession(request.headers).catch(() => null);

    const headers = new Headers(privateHeaders());
    for (const cookie of revokedHeaders?.getSetCookie() ?? []) {
      headers.append("set-cookie", cookie);
    }
    return result.status === "pending"
      ? Response.json({ status: "pending" }, { headers, status: 202 })
      : new Response(null, { headers, status: 204 });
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
  const database = getDb(bindings.DB);
  const remove = createAccountDeletionService({
    recordDeletion: (ownerId) => recordAccountDeletion(bindings, ownerId),
    markRequested: async (ownerId) => {
      const rows = await database
        .update(user)
        .set({ deletionRequestedAt: sql`coalesce(${user.deletionRequestedAt}, unixepoch())` })
        .where(eq(user.id, ownerId))
        .returning({ id: user.id });
      return rows.length > 0;
    },
    revokeSessions: (ownerId) => revokeUserSessions(bindings, ownerId),
    revokeOAuthGrants: (ownerId) => revokeRuntimeOAuthGrants(bindings, ownerId),
    deleteMedia: async (ownerId) => {
      const bucket = requireAvatarBucket(bindings.AVATARS);
      await deleteObjectsByPrefix(bucket, `cv-images/${ownerId}/`);
      await bucket.delete(avatarObjectKey(ownerId));
    },
    deleteAccount: async (ownerId) => {
      await database.delete(user).where(eq(user.id, ownerId));
    },
  });
  return observeOperation(
    "account.delete",
    () => remove(userId),
    (result) => (result.status === "pending" ? "pending" : "success"),
  );
}

export async function resumePendingAccountDeletions(
  bindings: ServerBindings,
  cursor?: string,
): Promise<void> {
  const database = getDb(bindings.DB);
  const owners = await database
    .select({ id: user.id })
    .from(user)
    .where(and(isNotNull(user.deletionRequestedAt), cursor ? gt(user.id, cursor) : undefined))
    .orderBy(asc(user.id))
    .limit(25);
  await Promise.all(
    owners.map(async (owner) => {
      await deleteRuntimeUserData(bindings, owner.id);
    }),
  );
  if (owners.length === 25) await resumePendingAccountDeletions(bindings, owners.at(-1)?.id);
}

export async function loadRuntimeAccountExport(
  bindings: ServerBindings,
  userId: string,
): Promise<AccountExport | null> {
  const database = getDb(bindings.DB);
  const [owner] = await database.select().from(user).where(eq(user.id, userId)).limit(1);
  if (!owner || owner.deletionRequestedAt) return null;

  const [providers, storedDocument, snapshot, acceptances, history, savedVersions, images] =
    await Promise.all([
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
        .select({
          payload: cvDocument.payload,
          revision: cvDocument.revision,
          version: cvDocument.version,
        })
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
      database
        .select({
          revision: cvDocumentRevision.revision,
          version: cvDocumentRevision.version,
          createdAt: cvDocumentRevision.createdAt,
          source: cvDocumentRevision.source,
        })
        .from(cvDocumentRevision)
        .where(eq(cvDocumentRevision.userId, userId)),
      database
        .select({
          id: cvVariant.id,
          name: cvVariant.name,
          locale: cvVariant.locale,
          version: cvVariant.version,
          pdfOptions: cvVariant.pdfOptions,
          updatedAt: cvVariant.updatedAt,
        })
        .from(cvVariant)
        .where(eq(cvVariant.userId, userId)),
      listAccountImages(requireAvatarBucket(bindings.AVATARS), userId),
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
          revision: stored.revision,
          version: stored.version,
          payload: parsePayload(
            await (
              await getAccountCipher(bindings)
            ).decrypt(stored.payload, userId, stored.version),
          ),
        }
      : null,
    exportedAt: new Date().toISOString(),
    format: EXPORT_FORMAT,
    history,
    images,
    legalAcceptances: acceptances,
    publicCv: publicSnapshot
      ? {
          discoverable: publicSnapshot.discoverable,
          displayName: publicSnapshot.displayName,
          headline: publicSnapshot.headline,
          location: publicSnapshot.location,
          payload: parsePayload(publicSnapshot.payload),
          version: publicSnapshot.version,
          documentRevision: publicSnapshot.documentRevision,
          publicUrlEnabled: publicSnapshot.publicUrlEnabled,
        }
      : null,
    version: EXPORT_VERSION,
    savedVersions,
  };
}

export function createRuntimeAccountHandler(bindings: ServerBindings) {
  const env = parseServerEnv(bindings);
  const allowedOrigins = new Set(env.WEB_ORIGINS.split(",").map((origin) => origin.trim()));

  return createAccountHandler({
    createExportBody: (userId, data) => createRuntimeAccountBackupStream(bindings, userId, data),
    handleImageImport: createRuntimeAccountImageImportHandler(bindings),
    deleteUserData: (userId) => deleteRuntimeUserData(bindings, userId),
    getSession: async (headers) => {
      const session = await getActiveSession(bindings, headers);
      return session ? { user: { id: session.user.id } } : null;
    },
    isAllowedOrigin: (origin) => Boolean(origin && allowedOrigins.has(origin)),
    loadAccountExport: (userId) => loadRuntimeAccountExport(bindings, userId),
    clearSession: async (headers) => {
      const auth = await getAuth(bindings);
      const { headers: responseHeaders } = await auth.api.signOut({
        headers,
        returnHeaders: true,
      });
      return responseHeaders;
    },
  });
}
