# Workspace navigation

## Persistent shell

Dashboard, insights, and MCP share one authenticated layout at their existing URLs.
Ordinary navigation keeps the sidebar mounted, including its collapsed state.
Only the page panel changes during data loading. On refresh, its placeholder matches the requested section and disappears when its content is ready.
If users have not accepted the current terms and privacy policy, they complete onboarding before they enter the workspace.

## Link behavior

Section entries have real URLs and support keyboard activation, modified clicks, and browser history.
Ordinary clicks use the router and do not request another document.
Changes to a section URL's search parameters do not rerun the shared session loader.
The active entry follows the URL, including back and forward navigation.

## Draft protection

Unsaved or saving edits retain their navigation guard. Sign-out checks that guard before leaving the workspace.
The editor does not store or restore unsaved form values across reloads.
Account image and username changes update shared navigation without a document reload.

See [web guidance](../apps/web/AGENTS.md) for implementation ownership.
