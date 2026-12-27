# Recovery and release decisions

Rehearse in isolation monthly and after storage or key changes. Targets: at most 24 hours of loss and two hours to recover.

## Storage changes

A migration baseline replacement needs separate approval, a checkpoint and a recovery plan.
Drain writers before changing storage. Deploy readers before writers. Compare owners, revisions, publication and image references before dropping data.
Convert older snapshots with matching readers in isolation. A failed deployment after migration needs a schema compatibility decision before rollback.

An avatar or CV image ETag is the last segment of the object key, so an unchanged image is confirmed without reading R2.
Store changed bytes under a key with a new last segment. Block an image in D1 before deleting its object.

Keep decryption keys separate from backups. Install new keys before switching writers and running `db:encrypt-cv:remote`.
Retain old keys until snapshots expire and cleanup records no longer need them.
Cleanup removes an unsettled write record after 24 hours, once its ownership check and any deletion succeed.
Requests have no hard time limit, so this is a margin. If a later write is also interrupted, the OAuth sweep still removes entries of deleted accounts. An image stored after its account was deleted stays.
Review a record that stays longer: confirm the writer stopped, compare D1, R2 and KV, and preserve active references.
Obtain authorization before remote reconciliation. Clean deleted accounts before retiring their markers. Check pending cleanup even after a successful cron.

## Restore

1. Confirm the requested database and bookmark. Record a rollback bookmark with matching assets and keys in restricted storage.
2. Capture D1 and R2 at one boundary. Keep physical object keys. Migrate the isolated candidate and close SQLite, including its WAL.
3. Seal the inputs on receipt. Keep that manifest; never regenerate it from damaged inputs.

```sh
bun run --filter @working-cv/server recovery:manifest \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --checkpoint /secure/recovery/checkpoint.json \
  --output /secure/recovery/manifest.json
```

Immediately before recovery, refresh the deletion ledger. Use an empty ledger only after verifying no requests match.
Supply keys from the secret store and use the original backup API origin.

```sh
bun run --filter @working-cv/server recovery:deletions:remote \
  --output /secure/recovery/deleted-users.json &&
bun run --filter @working-cv/server recovery:verify \
  --auth-origin https://api.working.cv \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --manifest /secure/recovery/manifest.json \
  --deleted-users /secure/recovery/deleted-users.json
```

Never restore a failed candidate. Reconcile missing assets, unfinished writes or deleted accounts in isolation and verify again.
Restore only the approved bookmark. Reapply deletions and revoke sessions and grants before reopening access.
Check private and public reads, saves, publication and images. On failure, return to the rollback bookmark with its assets and keys.

## Analytics release decision

Consent-free collection remains unapproved without documented balancing and transfer grounds.
Review processing countries, retention, rights and notices before launch.
If consent is required, verify opt-in before collection, refusal without losing CV access, and withdrawal.
