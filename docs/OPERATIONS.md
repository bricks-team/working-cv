# Operations and recovery

Recovery needs D1 data, matching R2 images, decryption keys, and deletion requests recorded after the snapshot.
A bookmark alone does not restore images or decryption keys.
The recovery targets are at most 24 hours of data loss and two hours of recovery time.
Verify these targets in an isolated rehearsal each month and after storage or key changes.

## Deployment and schema checks

Check an append-only migration against the protected base with `bun run quality:migrations origin/main`.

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

For a storage change, validate the converted current documents, revisions, application copies, and public snapshots before dropping columns.
Keep the same owners, revisions, publication settings, and image references. Verify each private payload after re-encryption.
A snapshot from before a storage change needs a matching reader and data conversion in isolation before it can serve traffic.

After inventory, run `db:verify:remote` to check all stored documents and image references against R2 and the registries.
If verification fails, stop deployment. Verification does not change or delete data. Do not use verification as a substitute for write suspension.
This check uses a remote development session with expiry, a temporary token, and the existing Worker keys.
It returns aggregates only. Keys, document contents, and cursors stay private.
Allow all pages to finish within the 30-minute session. Remove temporary local files and processes afterward.

## Key rotation

Install the new key without removing earlier decryption keys. Before you rotate data, switch all writers to the new active key.
`db:encrypt-cv:remote` rotates current documents, history, and application copies.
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

Use a bookmark no more than 30 days old. Use an empty ledger only when no matching deletion requests exist.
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
Do not include user identifiers, input documents, tokens, or original error messages.
Calculate failure rate per operation and latency from duration percentiles.
A cron job can succeed while account cleanup remains pending. Inspect both outcomes.

```sh
bun run --cwd apps/server wrangler tail --format json
```

Filter Worker logs by `event=operation` and the applicable operation name.
Deletion blocks access immediately and retries cleanup every 15 minutes.
The deletion marker and ledger block access while eventual KV deletion completes.
Monitor last successful cleanup and repeated pending or failure outcomes.
Deployment configuration owns alert recipients and failure-rate or latency thresholds.
Existing product events remain available for feature-use analysis.

## Account JSON backup

Every referenced image must exist in that registry snapshot and at its exact physical key.
A referenced managed avatar must also exist.
If history or copies disappear or ciphertext changes during download, retry at a stable point.
Do not restore incomplete downloads.

The Account tab provides the backup download, without a JSON import screen. The export records the selected publication source. A null source means the default résumé.

## Unfinished external writes

The `cv_image` registry records `uploading`, `ready`, `checking`, and `deleting` states with operation identifiers.
New document references require `ready`. The document write checks this condition in the same SQL statement.
Deletion reserves `checking`, then inspects current documents, publication, history, and copies.
Referenced images return to `ready` and retain their deletion request time.
The scheduled job checks references again. When no references remain, it removes objects and registry entries. This frees upload capacity.
Generation keys and operation comparisons prevent late completion or deletion from overwriting a newer upload.

An avatar URL's `v` value identifies the generation in the R2 object key.
The `avatar_object` registry uses `uploading`, `ready`, and `deleting`.
Only a completed generation matching current `user.image` is readable.
Backups use the snapshot URL's exact generation. They cannot substitute another object from the same account.
Unfinished replaced or deleted generations and unregistered objects fail deployment and recovery checks until cleanup completes.

Before R2 or KV writes, image uploads and OAuth usage, grant, and token writes create an encrypted cleanup intent.
Its key is `working-cv:media-write:<uuid>` in `OAUTH_KV`.
After writing, the executor marks `working-cv:media-write-settled:<uuid>`.
For deleted accounts, it removes the referenced R2 object, `working-cv:oauth-usage:` record, or OAuth key before removing both markers.
OAuth keys are referenced by `working-cv:oauth-state-write:<actualKVKey>`.

An interrupted write without a settled marker never becomes automatically complete.
Before reconciliation, confirm that the writer stopped. Then compare account state, R2 objects, and KV records.
For deleted accounts, remove residual objects and usage first.
For active accounts, preserve all document, publication, history, and copy references.
Remote reconciliation and object deletion require explicit operational authorization.
Do not remove markers, encrypted intents, or required decryption keys without this verification.
