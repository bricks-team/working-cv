import type { GrantSummary, OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import type { ServerBindings } from "./env";
import { isActiveUser } from "./auth";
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

export async function revokeRuntimeOAuthGrants(bindings: ServerBindings, userId: string) {
  const oauth = requireOAuth(bindings);
  const grants = await listGrants(bindings, userId);
  await Promise.all(grants.map((grant) => oauth.revokeGrant(grant.id, userId)));
  const namespace = bindings.OAUTH_KV;
  if (!namespace) throw new Error("OAuth storage is unavailable");
  const deleteUsage = async (cursor?: string): Promise<void> => {
    const page = await namespace.list({ cursor, prefix: `${USAGE_PREFIX}${userId}:` });
    await Promise.all(page.keys.map(({ name }) => namespace.delete(name)));
    if (!page.list_complete) await deleteUsage(page.cursor);
  };
  await deleteUsage();
}
