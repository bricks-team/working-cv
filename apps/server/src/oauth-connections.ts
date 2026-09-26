import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { user } from "./db/schema";
import type { GrantSummary, OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import type { ServerBindings } from "./env";
import { isActiveUser } from "./auth";
import { createCleanupProgress } from "./cleanup-progress";
import { createRuntimeMediaWriteService } from "./media-write";

const USAGE_PREFIX = "working-cv:oauth-usage:";
const USAGE_RETENTION_SECONDS = 31 * 24 * 60 * 60;

export interface OAuthConnection {
  id: string;
  clientId: string;
  clientName: string;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
  scopes: string[];
}

function requireOAuth(bindings: ServerBindings): OAuthHelpers {
  if (!bindings.OAUTH_PROVIDER) throw new Error("OAuth is unavailable");
  return bindings.OAUTH_PROVIDER;
}

function usageKey(userId: string, grantId: string) {
  return `${USAGE_PREFIX}${userId}:${grantId}`;
}

export async function recordRuntimeOAuthUsage(
  bindings: ServerBindings,
  userId: string,
  grantId: string,
  now = new Date(),
  accountIsActive = (ownerId: string) => isActiveUser(bindings, ownerId),
): Promise<void> {
  if (!bindings.OAUTH_KV) throw new Error("OAuth storage is unavailable");
  const namespace = bindings.OAUTH_KV;
  const key = usageKey(userId, grantId);
  await createRuntimeMediaWriteService(bindings, accountIsActive).write(userId, key, () =>
    namespace.put(key, now.toISOString(), {
      expirationTtl: USAGE_RETENTION_SECONDS,
    }),
  );
}

async function listGrants(
  bindings: ServerBindings,
  userId: string,
  cursor?: string,
): Promise<GrantSummary[]> {
  const oauth = requireOAuth(bindings);
  const page = await oauth.listUserGrants(userId, { cursor, limit: 100 });
  return page.cursor
    ? [...page.items, ...(await listGrants(bindings, userId, page.cursor))]
    : page.items;
}

export async function listRuntimeOAuthConnections(
  bindings: ServerBindings,
  userId: string,
): Promise<OAuthConnection[]> {
  const grants = await listGrants(bindings, userId);
  return Promise.all(
    grants.map(async (grant) => {
      const metadata: unknown = grant.metadata;
      const clientName =
        metadata &&
        typeof metadata === "object" &&
        "clientName" in metadata &&
        typeof metadata.clientName === "string"
          ? metadata.clientName
          : grant.clientId;
      return {
        id: grant.id,
        clientId: grant.clientId,
        clientName,
        createdAt: new Date(grant.createdAt * 1000).toISOString(),
        expiresAt: grant.expiresAt ? new Date(grant.expiresAt * 1000).toISOString() : null,
        lastUsedAt: (await bindings.OAUTH_KV?.get(usageKey(userId, grant.id))) ?? null,
        scopes: grant.scope,
      };
    }),
  );
}

export async function revokeRuntimeOAuthConnection(
  bindings: ServerBindings,
  userId: string,
  grantId: string,
): Promise<boolean> {
  const grants = await listGrants(bindings, userId);
  if (!grants.some(({ id }) => id === grantId)) return false;
  await requireOAuth(bindings).revokeGrant(grantId, userId);
  await bindings.OAUTH_KV?.delete(usageKey(userId, grantId));
  return true;
}

/** Account deletion drains bounded pages; its durable marker already blocks token use. */
export async function revokeRuntimeOAuthGrants(
  bindings: ServerBindings,
  userId: string,
): Promise<boolean> {
  const namespace = bindings.OAUTH_KV;
  if (!namespace) throw new Error("OAuth storage is unavailable");
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userId)),
  );
  const ownerHash = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const progress = createCleanupProgress(bindings, `working-cv:oauth-cleanup:${ownerHash}`);
  const stored = await progress.get();
  const parsed = stored ? (JSON.parse(stored) as { stage: number; cursor: string }) : null;
  let stage =
    parsed && Number.isInteger(parsed.stage) && parsed.stage >= 0 && parsed.stage < 3
      ? parsed.stage
      : 0;
  let cursor = parsed && typeof parsed.cursor === "string" ? parsed.cursor : undefined;
  const prefixes = [`token:${userId}:`, `grant:${userId}:`, `${USAGE_PREFIX}${userId}:`];
  for (; stage < prefixes.length; stage += 1) {
    // eslint-disable-next-line no-await-in-loop -- Reuse the provider cursor, including empty pages caused by KV tombstones.
    const page = await namespace.list({ prefix: prefixes[stage], limit: 5, cursor });
    // eslint-disable-next-line no-await-in-loop -- Preserve the account marker until every deletion in this page succeeds.
    await page.keys.reduce<Promise<void>>(async (previous, { name }) => {
      await previous;
      await namespace.delete(name);
    }, Promise.resolve());
    if (!page.list_complete) {
      // eslint-disable-next-line no-await-in-loop -- Persist continuation only after every listed key was deleted.
      await progress.set(JSON.stringify({ stage, cursor: page.cursor }));
      return false;
    }
    cursor = undefined;
  }
  await progress.delete();
  return true;
}

/** A repeated sweep removes account-owned KV records that become visible after account cleanup. */
export async function resumeOrphanedOAuthState(bindings: ServerBindings): Promise<void> {
  const namespace = bindings.OAUTH_KV;
  if (!namespace) throw new Error("OAuth storage is unavailable");
  const progress = createCleanupProgress(bindings, "working-cv:oauth-orphan-cursor");
  const stored = await progress.get();
  const parsed = stored ? (JSON.parse(stored) as { stage: number; cursor?: string }) : null;
  const stage =
    parsed && Number.isInteger(parsed.stage) && parsed.stage >= 0 && parsed.stage < 3
      ? parsed.stage
      : 0;
  const cursor = parsed && typeof parsed.cursor === "string" ? parsed.cursor : undefined;
  const prefix = ["token:", "grant:", USAGE_PREFIX][stage];
  if (!prefix) throw new Error("Invalid OAuth cleanup target");
  const page = await namespace.list({ prefix, limit: 5, cursor });
  const database = getDb(bindings.DB);
  let failed = false;
  await page.keys.reduce<Promise<void>>(async (previous, { name }) => {
    await previous;
    try {
      const userId = name.slice(prefix.length).split(":", 1)[0];
      if (!name.startsWith(prefix) || !userId) throw new Error("Invalid OAuth storage key");
      const [owner] = await database
        .select({ deletionRequestedAt: user.deletionRequestedAt })
        .from(user)
        .where(eq(user.id, userId))
        .limit(1);
      if (!owner || owner.deletionRequestedAt !== null) await namespace.delete(name);
    } catch {
      failed = true;
    }
  }, Promise.resolve());
  await progress.set(
    JSON.stringify(
      page.list_complete ? { stage: (stage + 1) % 3 } : { stage, cursor: page.cursor },
    ),
  );
  if (failed) throw new Error("OAuth cleanup is incomplete");
}
