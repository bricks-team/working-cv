# Operations and recovery

Recovery needs D1 data, matching R2 images, decryption keys, and deletion requests recorded after the snapshot.
A bookmark alone does not restore images or decryption keys.
The recovery targets are at most 24 hours of data loss and two hours of recovery time.
Verify these targets in an isolated rehearsal each month and after storage or key changes.

## Deployment and schema checks

Pull request CI compares applied SQL files and their metadata with the protected base.
Append new migration entries. Do not change or reorder existing entries.
To run the same comparison locally, run `bun run quality:migrations origin/main`.

Baseline replacement requires separate operational authorization. Do not bypass the check in a migration pull request.
Record the approved replacement, checkpoint, and recovery plan in the dedicated transition issue before the change.

Deploy server support for new CV document fields before deploying web writers.
Open browser tabs keep the old document schema. That schema can reject documents with new fields.
Reload those tabs to use the deployed reader. Do not remove unknown fields to force a stale client save.

`bun run --filter @working-cv/server deploy` records a Time Travel bookmark in `apps/server/.artifacts/recovery-checkpoints` before remote migrations.
A checkpoint failure stops migration and deployment. Keep checkpoints outside Git in restricted operational storage.
If deployment fails, check whether the previous Worker can use the changed schema. Use the result to decide whether to restore data.

If a deployment or rollback changes a storage contract, stop writes. Wait for active requests to finish. Then verify and make the change.
Do not run writers that bypass document revisions or image reservations alongside current writers.
Schema inventory derives its reference by applying current migrations to empty SQLite.
It compares owned SQL objects, CHECK expressions, column types, defaults, nullability, primary keys, foreign keys, and indexes.
Index columns, key order, and uniqueness must match. The comparison ignores objects that the platform owns.
Physical column order, constraint names, inline CHECK placement, and self-table qualification do not affect comparison.

After inventory, run `db:verify:remote` to check all stored documents and image references against R2 and the registries.
If verification fails, stop deployment. Verification does not change or delete data. Do not use verification as a substitute for write suspension.
This check uses a remote development session with expiry, a temporary token, and the existing Worker keys.
It returns aggregates only. Keys, document contents, and cursors stay private.
Documents use five entries per request. Avatar references, registries, and R2 listings use 100 entries per request.
Each page request times out after 60 seconds. All pages must finish within the same 30-minute session.
The session does not change production Worker versions or routes. Remove temporary local files and processes afterward.

## Key rotation

Install the new key without removing earlier decryption keys. Before you rotate data, switch all writers to the new active key.
`db:encrypt-cv:remote` rotates current documents, history, and application copies.
It updates only unchanged ciphertext. On conflict, it reads the latest value. Rotation allows five attempts per document, including the first.
The final check requires every row to decrypt with the active key.
It also checks `OAUTH_KV` records under `working-cv:media-write:` against their key and additional authenticated data.
These cleanup records cannot rotate safely because KV lacks atomic compare-and-update.
If records still need an old key, complete cleanup or reconcile the records. Then run verification again.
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

Import a trusted D1 export into an isolated environment. Apply the current migrations.
Close connections and WAL before using the SQLite file.
Deletion requests live separately in `OAUTH_KV` as SHA-256 user hashes and deletion times.
The deletion requests remain for 35 days after the last cleanup attempt.
Export this ledger immediately before recovery:

```sh
bun run --filter @working-cv/server recovery:deletions:remote \
  --output /secure/recovery/deleted-users.json
```

The file is an array of `{ "userIdHash": "hash", "deletedAt": "ISO 8601 timestamp" }` objects.
The verifier hashes restored user IDs identically and rejects bookmarks older than 30 days.
Use an empty ledger only when no matching deletion requests exist.
If deleted accounts reappear, remove their D1 data, R2 objects, sessions, and OAuth connections. Then create a new candidate and manifest.

Create the manifest when the source materials arrive. Use that retained manifest during rehearsals.
Do not regenerate it from damaged inputs. Both manifest creation and verification reject unresolved WAL contents.
The following paths represent operator-prepared isolated inputs:

```sh
bun run --filter @working-cv/server recovery:manifest \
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
bun run --filter @working-cv/server recovery:verify \
  --auth-origin https://api.working.cv \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --manifest /secure/recovery/manifest.json \
  --deleted-users /secure/recovery/deleted-users.json
```

The verifier checks schema, SQLite integrity, foreign keys, publication references, image generations, registries, and deletion exclusions.
It also checks decryption and format for current documents, history, and application copies.
Archive contents must match exact paths and hashes. Extra files, missing files, symlinks, and special filesystem entries fail.
If uploads, checks, or deletions are unfinished, reconcile registry entries and objects before you verify again.
An avatar must match the account URL's exact generation. Another generation cannot substitute for it.
Success output contains counts only. Never log documents, keys, or user identifiers.

If a check fails, do not restore the remote database. After verification passes, use this procedure:

1. Confirm the database and bookmark that the user explicitly requested.
2. Record a new bookmark for the current state. Prepare matching R2 inputs and keys.
3. Restore only the requested database and bookmark.
4. Reapply deletion requests. Revoke sessions and OAuth grants.
5. Verify private reads, public reads, saves, publication, and image access.

If recovery fails, restore the pre-recovery state with the separately recorded bookmark and matching inputs.

## Observe results

Save, publication, document restoration, account deletion, and cron jobs emit structured operation logs.
Fields include `event: "operation"`, `operation`, `outcome`, and `durationMs`.
Do not include user identifiers, input documents, tokens, or original error messages.
Outcomes are `success`, `failure`, and deletion-retry `pending`.
Calculate failure rate per operation and latency from duration percentiles.
A cron job can succeed while account cleanup remains pending. Inspect both outcomes.

```sh
bun run --cwd apps/server wrangler tail --format json
```

Filter Worker logs by `event=operation` and the applicable operation name.
Names include `cv.save`, `cv.publish`, `cv.sync`, `cv.restore`, `account.delete`, `cron.deletion_cleanup`, and `cron.retention`.
Deletion blocks access immediately and retries cleanup every 15 minutes.
Each execution handles five accounts. For each account, the job reads five entries per OAuth token, grant, or usage prefix. It reads 100 entries per R2 page.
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
History, copies, and images stream one entry at a time. The server loads each entry on demand.
The response is private and cannot enter a shared cache.
Every referenced image must exist in that registry snapshot and at its exact physical key.
A referenced managed avatar must also exist.
If history or copies disappear or ciphertext changes during download, retry at a stable point.
Do not restore incomplete downloads.

The Account tab provides the backup download, without a JSON import screen. The export records the selected publication source. A null source means the default résumé.
The server provides authenticated `/api/account/import/images/:id` and GraphQL `restoreBackupDocument`.
Restoration checks the current revision and image references, then replaces only the private document. Publication remains unchanged.
Owners can create and edit named résumés from the workspace sidebar. These private documents use the application-copy storage and are included in account exports and key rotation. Restoring a copy onto the default résumé or restoring a historical revision remains a separate GraphQL action.

## Unfinished external writes

The `cv_image` registry records `uploading`, `ready`, `checking`, and `deleting` states with operation identifiers.
New document references require `ready`. The document write checks this condition in the same SQL statement.
Deletion reserves `checking`, then inspects current documents, publication, history, and copies.
Referenced images return to `ready` and retain their deletion request time.
The scheduled job checks references again. When no references remain, it removes objects and registry entries. This frees upload capacity.
The 15-minute job examines the oldest 25 pending images and retries failed deletion.
It takes over uploads or checks interrupted for 15 minutes with a new operation identifier.
Generation keys and operation comparisons prevent late completion or deletion from overwriting a newer upload.

An avatar URL's `v` value identifies the generation in the R2 object key.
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
Before reconciliation, confirm that the writer stopped. Then compare account state, R2 objects, and KV records.
For deleted accounts, remove residual objects and usage first.
For active accounts, preserve all document, publication, history, and copy references.
Remote reconciliation and object deletion require explicit operational authorization.
Do not remove markers, encrypted intents, or required decryption keys without this verification.
