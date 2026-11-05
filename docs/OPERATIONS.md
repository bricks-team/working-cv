# Operations and recovery

Recovery needs D1 data, matching R2 images, decryption keys, and deletion requests recorded after the snapshot.
A bookmark alone cannot establish image or key recovery.
The recovery targets are at most 24 hours of data loss and two hours of recovery time.
Verify these targets in an isolated rehearsal each month and after storage or key changes.

## Deployment and schema checks

Deploy server support for new CV document fields before deploying web writers.
Existing browser tabs retain their bundled strict document schemas and can reject documents containing new fields.
Reload those tabs to use the deployed reader. Do not remove unknown fields to force a stale client save.

`yarn workspace @working-cv/server deploy` records a Time Travel bookmark in `.artifacts/recovery-checkpoints` before remote migrations.
A checkpoint failure stops migration and deployment. Keep checkpoints outside Git in restricted operational storage.
If deployment fails, check the previous Worker's compatibility with the changed schema before choosing data restoration.

When a deployment or rollback changes storage contracts, stop writes and wait for active requests to finish before verification and transition.
Do not run writers that bypass document revisions or image reservations alongside current writers.
Schema inventory derives its reference by applying current migrations to empty SQLite.
It compares owned SQL objects, CHECK expressions, column types, defaults, nullability, primary keys, foreign keys, and indexes.
Index columns, key order, and uniqueness must match. Platform-owned objects are excluded.
Physical column order, constraint names, inline CHECK placement, and self-table qualification do not affect comparison.
Migration tests seed each prior stage, then upgrade it and verify account and document preservation.

After inventory, run `db:verify:remote` to check all stored documents and image references against R2 and the registries.
Failure stops deployment. Verification never converts or deletes data and does not replace write suspension.
This check uses a remote development session with expiry, a temporary token, and the existing Worker keys.
It returns aggregates only. Keys, document contents, and cursors stay private.
Documents use five entries per request. Avatar references, registries, and R2 listings use 100 entries per request.
Every page must complete within 30 minutes. A failed page or expired session fails the complete check.
The session does not change production Worker versions or routes. Remove temporary local files and processes afterward.

## Key rotation

Install the new key together with previous decryption keys. Switch all writers to the new active key before rotation.
`db:encrypt-cv:remote` rotates current documents, history, and application copies.
It updates only unchanged ciphertext. On conflict, it reads the latest value and retries at most five times.
The final check requires every row to decrypt with the active key.
It also checks `OAUTH_KV` records under `working-cv:media-write:` against their key and additional authenticated data.
These cleanup records cannot rotate safely because KV lacks atomic compare-and-update.
If an old key remains necessary, complete cleanup or operational reconciliation, then repeat verification.
Do not remove previous keys after a failed check.

Historical recoverable snapshots can still need old keys after current data rotates.
Retire a key only after its snapshot retention ends and no unfinished cleanup record needs it.
Keep keys in a secret store separate from backups. Repository files, manifests, and logs contain key identifiers only.

## Prepare recovery inputs

Use write suspension or a consistent snapshot boundary to collect D1 and R2 together.
Preserve the original object keys from `avatar_object.object_key` and `cv_image.object_key` in the archive.
Avatar keys use `avatars/<userId>/<generationUUID>`.
Gallery keys use `cv-images/<userId>/<imageId>.<generationUUID>.webp`.
Do not reconstruct a physical gallery key from its logical image ID. Include images referenced by history and application copies.

Import a trusted D1 export into isolation and apply current migrations.
Close connections and WAL before using the SQLite file.
Deletion requests live separately in `OAUTH_KV` as SHA-256 user hashes and deletion times.
They remain for 35 days after the last cleanup attempt.
Export this ledger immediately before recovery:

```sh
yarn workspace @working-cv/server recovery:deletions:remote \
  --output /secure/recovery/deleted-users.json
```

The file is an array of `{ "userIdHash": "hash", "deletedAt": "ISO 8601 timestamp" }` objects.
The verifier hashes restored user IDs identically and rejects bookmarks older than 30 days.
Use an empty ledger only when no matching deletion requests exist.
If deleted accounts reappear, remove their D1, R2, sessions, and OAuth connections before creating a new candidate and manifest.

Create the manifest when the source materials arrive. Use that retained manifest during rehearsals.
Do not regenerate it from damaged inputs. Both manifest creation and verification reject unresolved WAL contents.
The following paths represent operator-prepared isolated inputs:

```sh
yarn workspace @working-cv/server recovery:manifest \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --checkpoint /secure/recovery/checkpoint.json \
  --output /secure/recovery/manifest.json
```

The manifest binds the bookmark, capture time, database hash, required key identifiers, and R2 file hashes.

## Verify and restore

Inject `CV_DOCUMENT_ACTIVE_KEY_ID` and the required keys from `CV_DOCUMENT_KEY_V1` through `CV_DOCUMENT_KEY_V8` through the secret store.
Set `--auth-origin` to the original backup server origin so managed avatars remain distinct from external URLs.
The command opens SQLite read-only and does not modify remote services or inputs.

```sh
yarn workspace @working-cv/server recovery:verify \
  --auth-origin https://api.working.cv \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --manifest /secure/recovery/manifest.json \
  --deleted-users /secure/recovery/deleted-users.json
```

The verifier checks schema, SQLite integrity, foreign keys, publication references, image generations, registries, and deletion exclusions.
It also checks decryption and format for current documents, history, and application copies.
Archive contents must match exact paths and hashes. Extra files, missing files, symlinks, and special filesystem entries fail.
Unfinished uploads, checks, or deletions require registry and object reconciliation first.
An avatar must match the account URL's exact generation. Another generation cannot substitute for it.
Success output contains counts only. Never log documents, keys, or user identifiers.
`test:operations` covers valid recovery, wrong keys, damaged or missing images, and deleted-account reappearance with synthetic inputs.

A failed check blocks remote restoration.
Restore only the database and bookmark explicitly requested by the user.
Record a fresh current bookmark before restoration and prepare matching R2 inputs and keys.
After restoration, reapply deletion requests and revoke sessions and OAuth grants.
Verify private and public reads, saving, publication, and image access.
If recovery fails, use the separately recorded bookmark and matching inputs to restore the pre-recovery state.

## Observe results

Save, publication, document restoration, account deletion, and cron jobs emit structured operation logs.
Fields include `event: "operation"`, `operation`, `outcome`, and `durationMs`.
Do not include user identifiers, input documents, tokens, or original error messages.
Outcomes are `success`, `failure`, and deletion-retry `pending`.
Calculate failure rate per operation and latency from duration percentiles.
A cron job can succeed while account cleanup remains pending. Inspect both outcomes.

```sh
yarn workspace @working-cv/server wrangler tail --format json
```

Filter Worker logs by `event=operation` and the applicable operation name.
Names include `cv.save`, `cv.publish`, `cv.sync`, `cv.restore`, `account.delete`, `cron.deletion_cleanup`, and `cron.retention`.
Deletion blocks access immediately and retries cleanup every 15 minutes.
Each execution handles five accounts. Per account, each OAuth token, grant, or usage prefix yields five entries; R2 yields 100.
An encrypted cursor with a 24-hour TTL continues pages and accounts. Failed accounts retry on later passes.
A single owner-scoped D1 statement revokes sessions.
The deletion marker and ledger block access while eventual KV deletion completes.
A separate sweep rotates token, grant, and usage prefixes to reclaim late-visible keys for missing or deleting owners.
Active account keys remain intact. Statistics retention runs daily at 03:00 UTC.
Monitor last successful cleanup and repeated pending or failure outcomes.
Deployment configuration owns alert recipients and failure-rate or latency thresholds.
Existing product events remain available for feature-use analysis.

## Account JSON backup

Account downloads have a 160 MiB limit.
A D1 batch fixes the account, documents, lists, and image registry snapshot.
History, copies, and images stream one entry at a time.
Every referenced image must exist in that registry snapshot and at its exact physical key.
A referenced managed avatar must also exist.
If history or copies disappear or ciphertext changes during download, retry at a stable point.
Do not restore incomplete downloads.

Web settings provide backup download, without a JSON import screen.
The server provides authenticated `/api/account/import/images/:id` and GraphQL `restoreBackupDocument`.
Restoration checks the current revision and image references, then replaces only the private document. Publication remains unchanged.
Owner GraphQL also provides application-copy and history reads and restoration without a web management screen.

## Unfinished external writes

The `cv_image` registry records `uploading`, `ready`, `checking`, and `deleting` states with operation identifiers.
New document references require `ready`.
Deletion reserves `checking`, then inspects current documents, publication, history, and copies.
Referenced images return to `ready` and retain their deletion request time.
Cron rechecks references and removes physical objects and registry entries only after all references disappear, restoring upload capacity.
The 15-minute job examines the oldest 25 pending images and retries failed deletion.
It takes over uploads or checks interrupted for 15 minutes with a new operation identifier.
Generation keys and operation comparisons prevent late completion or deletion from overwriting a newer upload.

An avatar URL's `v` value equals its path's generation UUID.
The `avatar_object` registry uses `uploading`, `ready`, and `deleting`.
Only a completed generation matching current `user.image` is readable.
Backups use the snapshot URL's exact generation. They cannot substitute another object from the same account.
Unfinished replaced or deleted generations and unregistered objects fail deployment and recovery checks until cleanup completes.

Before R2 or KV writes, image uploads and OAuth usage, grant, and token writes create an encrypted cleanup intent.
Its key is `working-cv:media-write:<uuid>` in `OAUTH_KV`.
It stores the user identifier, object keys, and operation time with CV keyring encryption.
The additional authenticated data is `media-write:<uuid>` and the format version is 1.
After writing, the executor marks `working-cv:media-write-settled:<uuid>`.
For deleted accounts, it removes the referenced R2 object, `working-cv:oauth-usage:` record, or OAuth key before removing both markers.
OAuth keys are referenced by `working-cv:oauth-state-write:<actualKVKey>`.
Cron retries at most 25 intents every 15 minutes and persists a KV cursor.

An interrupted write without a settled marker never becomes automatically complete.
An operator must confirm the writer has stopped, then compare account state, R2 objects, and KV records before reconciliation.
For deleted accounts, remove residual objects and usage first.
For active accounts, preserve all document, publication, history, and copy references.
Remote reconciliation and object deletion require explicit operational authorization.
Do not remove markers, encrypted intents, or required decryption keys without this verification.
