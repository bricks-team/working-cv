import type { ServerBindings } from "./env";

export const ACCOUNT_DELETION_RETENTION_SECONDS = 35 * 24 * 60 * 60;
const LEDGER_PREFIX = "working-cv:account-deletion:";

async function ledgerKey(userId: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userId));
  const hash = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `${LEDGER_PREFIX}${hash}`;
}

export async function recordAccountDeletion(
  bindings: ServerBindings,
  userId: string,
  now = new Date(),
) {
  if (!bindings.OAUTH_KV) throw new Error("Account deletion ledger is unavailable");
  await bindings.OAUTH_KV.put(await ledgerKey(userId), now.toISOString(), {
    expirationTtl: ACCOUNT_DELETION_RETENTION_SECONDS,
  });
}

export async function isAccountDeletionRecorded(bindings: ServerBindings, userId: string) {
  if (!bindings.OAUTH_KV) throw new Error("Account deletion ledger is unavailable");
  return (await bindings.OAUTH_KV.get(await ledgerKey(userId))) !== null;
}
