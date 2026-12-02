# Workspace navigation

## Persistent shell

Dashboard, My CV, insights, and MCP share one authenticated layout.
Ordinary navigation keeps the sidebar mounted, including its collapsed state.
Only the page panel changes during data loading. On refresh, its placeholder matches the requested section and disappears when its content is ready.
If users have not accepted the current terms and privacy policy, they complete onboarding before they enter the workspace.

## Link behavior

Section entries have real URLs and support keyboard activation, modified clicks, and browser history.
Ordinary clicks use the router and do not request another document.
Changes to a section URL's search parameters do not rerun the shared session loader.
The active entry follows the URL, including back and forward navigation.
The résumé selector appears above the section list on desktop and in the mobile drawer. Without a résumé ID, the workspace opens the existing default résumé. A named résumé has its own edit revision and keeps its selection across sections, private preview, and reloads.
Creating a named résumé asks once whether to start blank or copy the selected résumé's saved contents. A copy has no public link. Editing or exporting it does not change the source document or the default résumé's publication.

## Draft protection

Unsaved or saving edits retain their navigation guard. Sign-out checks that guard before leaving the workspace.
The editor does not store or restore unsaved form values across reloads.
Account image and username changes update shared navigation without a document reload.

See [web guidance](../apps/web/AGENTS.md) for implementation ownership.
