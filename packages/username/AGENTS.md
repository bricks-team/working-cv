# Username guidance

This package owns username syntax and reserved names for both server and web validation.

- `USERNAME_PATTERN` permits 3 to 30 characters: lowercase letters, digits, hyphens, and underscores.
- Normalize values with `normalizeUsername` before comparison and storage.
- Keep product-route names and well-known brand names in separate reserved lists.
- Add each new static top-level route to the product reserved list.
- `apps/web/src/lib/reserved-routes.test.ts` checks that route and reserved-name lists agree.
- If a new rule would reject stored usernames, do not adopt it.
- Keep this package free of runtime dependencies. Worker and browser use the same source.
