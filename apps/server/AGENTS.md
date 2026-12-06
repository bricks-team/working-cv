# Server guidance

Keep Worker entry points limited to wiring. Do not log secrets or user data.
Scope private data access to the authenticated owner through `ownerData(ctx)`. Keep public reads on published snapshots.
Do not expose arbitrary SQL, mutable query builders, or caller-selected owner IDs in the owner-data API.
See [operations](../../docs/OPERATIONS.md) for storage changes.
