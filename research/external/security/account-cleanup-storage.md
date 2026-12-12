# Account cleanup storage

- Reviewed: 2026-09-26

## Sources

- [Cloudflare Workers OAuth Provider source](https://github.com/cloudflare/workers-oauth-provider/blob/main/src/oauth-provider.ts)
- [Cloudflare Workers KV limits](https://developers.cloudflare.com/kv/platform/limits/)
- [Cloudflare Workers KV list keys](https://developers.cloudflare.com/kv/api/list-keys/)
- [Better Auth session management](https://better-auth.com/docs/concepts/session-management)

## Adopt

An empty KV page may still have a continuation cursor. Cleanup completion depends on the full traversal.

## Do Not Adopt

An elapsed wait does not establish physical deletion from every replica. Plaintext identifiers and credentials are outside the cleanup record.

## Provenance

- The original review checked OAuth Provider 0.10.3 dist/oauth-provider.js and official source for internal key and revocation contracts.
- Before upgrading the provider, verify its token and grant key formats against account cleanup. The server manifest declares the dependency.
- No upstream implementation code is copied.

## Local Evidence

- `apps/server/src/account.ts`
- `apps/server/src/cleanup-progress.ts`
- `apps/server/src/oauth-connections.ts`
- `apps/server/src/auth-storage.ts`
- `apps/server/package.json`
