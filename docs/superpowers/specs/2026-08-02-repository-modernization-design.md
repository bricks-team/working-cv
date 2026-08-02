# Repository Modernization Design

## Objective

working.cv uses a single current architecture across runtime code, generated contracts, tests, and documentation. The web application uses Vite, TanStack Router, Paraglide JS, Relay, and Cloudflare Workers. The server exposes the encrypted CV model through GraphQL and owns authentication, account recovery, public snapshots, and D1 persistence.

## Internationalization

Paraglide JS owns message compilation and locale resolution. English is the base locale and Korean is supported. Browser URLs remain locale-neutral.

Locale resolution uses the following strategy order:

1. Paraglide's locale cookie
2. The browser's preferred language
3. English as the base locale

Components import generated message functions directly. Message parameters are statically typed. Rich text uses Paraglide markup callbacks. Non-translatable suggestion data, including skill and project-tag candidates, lives in typed application constants.

The document title is `working.cv` and is declared in `apps/web/index.html`. The root route synchronizes the resolved locale to the document language attribute. Locale changes use Paraglide's runtime and reload the current locale-neutral URL.

## Web Runtime

The web workspace is a client-rendered Vite application. TanStack Router owns browser navigation and route boundaries. Relay owns GraphQL server state. Better Auth's browser client communicates with the standalone API origin using credentials.

OAuth uses two distinct destinations:

- The provider callback URI targets the API authentication handler.
- The application callback URL targets the absolute web dashboard URL.

The application always sends an absolute post-authentication callback URL derived from the web origin. Deployment documentation lists the exact production and local OAuth values without framework-specific aliases.

## Server Data Contract

The server stores encrypted private CV documents, public CV snapshots, account-recovery envelopes, authentication records, usernames, and username redirects. GraphQL exposes only the current encrypted-document contract. The checked-in D1 baseline represents the complete current schema.

Schema generation, Relay artifact generation, and contract checks ensure the server schema and web operations stay synchronized.

## Repository Configuration

Shared TypeScript configuration contains only presets consumed by active workspaces. Nx outputs, Relay excludes, quality checks, lint suppressions, and workspace rules describe the Vite, TanStack Router, Relay, and Cloudflare architecture directly.

Generated output and local build caches remain ignored through tool-neutral rules where possible. Product content may mention technologies that users can add to a CV; those values do not define repository dependencies.

## Documentation

Repository documentation describes the current product and engineering contracts. Obsolete specifications are removed. Current specifications use direct present-tense statements and link to authoritative source, test, schema, or configuration evidence.

Documentation is organized by purpose:

- `DESIGN.md` records product-level design decisions.
- `specs/` records current implementation contracts.
- `docs/` records operational and developer guides.
- `plans/` records active implementation plans.
- `research/` records decision evidence.

Git history is the archive for replaced designs and completed transitions.

## Research

Research uses this structure:

```text
research/
├── README.md
├── template.md
├── external/
└── internal/
```

External notes record a review date, primary sources, adopted behavior, excluded behavior, provenance constraints, and local evidence. Internal notes record the question, decision, rationale, and local evidence. Validation scans both directories recursively and applies the contract for each note type.

Only authoritative, current evidence is retained. Product plans and superseded reviews are represented by current specifications or Git history.

## Verification

The change is complete when all of the following evidence is current and successful:

- Paraglide generation and message type checking
- GraphQL schema and Relay artifact drift checks
- repository lint and format checks
- workspace type checks
- unit and integration tests
- web production and Cloudflare builds
- critical browser workflows for authentication, onboarding, dashboard, public CV, and locale detection
- repository-wide searches showing no project-level Next.js runtime or configuration references
- documentation and research validation against the current directory contracts

## Delivery

Work is organized as focused conventional commits on `refactor/modernize-repository`. A pull request targets `main`, documents the exact OAuth callback and application redirect URLs, and remains available for CI and review feedback.
