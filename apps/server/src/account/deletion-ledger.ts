import type { ServerBindings } from "~/platform/env";

const ACCOUNT_DELETION_RETENTION_SECONDS = 35 * 24 * 60 * 60;
const LEDGER_PREFIX = "working-cv:account-deletion:";

function deletionLedger(bindings: ServerBindings) {
  if (!bindings.OAUTH_KV) throw new Error("Account deletion ledger is unavailable");
  return bindings.OAUTH_KV;
}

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
  await deletionLedger(bindings).put(await ledgerKey(userId), now.toISOString(), {
    expirationTtl: ACCOUNT_DELETION_RETENTION_SECONDS,
  });
}

export async function isAccountDeletionRecorded(bindings: ServerBindings, userId: string) {
  return (await deletionLedger(bindings).get(await ledgerKey(userId))) !== null;
}

export async function recordedAccountDeletions(
  bindings: ServerBindings,
  userIds: readonly string[],
) {
  const deleted = new Set<string>();
  if (userIds.length === 0) return deleted;
  const keys = await Promise.all(userIds.map(ledgerKey));
  const records = await deletionLedger(bindings).get(keys, "text");
  for (const [index, userId] of userIds.entries()) {
    const key = keys[index];
    if (!key || !records.has(key)) throw new Error("Incomplete account deletion ledger response");
    if (records.get(key) !== null) deleted.add(userId);
  }
  return deleted;
}
