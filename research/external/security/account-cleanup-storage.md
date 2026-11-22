# Account cleanup storage

- Reviewed: 2026-09-26

### Sources

- [Cloudflare Workers OAuth Provider source](https://github.com/cloudflare/workers-oauth-provider/blob/main/src/oauth-provider.ts)
- [Cloudflare Workers KV limits](https://developers.cloudflare.com/kv/platform/limits/)
- [Cloudflare Workers KV list keys](https://developers.cloudflare.com/kv/api/list-keys/)
- [Better Auth session management](https://better-auth.com/docs/concepts/session-management)

### Adopt

- D1 owns sessions. Revoke them with one owner-scoped SQL statement and foreign-key cleanup.
- Page OAuth token, grant, and usage prefixes in small batches. The installed revokeGrant scans all linked tokens and is unsuitable for bulk cleanup.
- KV listings use UTF-8 lexical order. An empty page can still contain a cursor. Use `list_complete` and the returned cursors to continue.
- Keep deletion markers after failure. Handle five accounts and five entries per OAuth prefix to share cron budgets with image and journal cleanup.
- Encrypt progress and apply a 24-hour TTL. Restart traversal when key changes make progress unreadable.
- KV listing delay has no assumed upper bound. Markers and the ledger block access while journals and orphan sweeps reclaim late-visible objects.
- Preserve active account keys.

### Do Not Adopt

- An elapsed wait or empty page does not establish physical deletion from every replica.
- Do not store plaintext sessions, tokens, or user identifiers in cleanup progress.

### Provenance

- The original review checked OAuth Provider 0.10.3 dist/oauth-provider.js and official source for internal key and revocation contracts.
- The current dependency is 1.2.3. Regression tests protect this internal dependency during upgrades.
- No upstream implementation code is copied.

### Local Evidence

- `apps/server/src/account.ts`
- `apps/server/src/account-cleanup.test.ts`
- `apps/server/src/cleanup-progress.ts`
- `apps/server/src/oauth-connections.ts`
- `apps/server/src/auth-storage.ts`
- `apps/server/src/auth-storage.test.ts`
- `apps/server/src/entry.test.ts`
