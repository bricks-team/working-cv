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
Creating a named résumé asks once whether to start blank or copy the selected résumé's saved contents. New copies are private. Switching the editor never switches the public résumé.

## Settings scope

Layout, theme, file import, and PDF export use the résumé selected in the sidebar. Publishing and account settings are shared. The account tab includes the JSON download for all account data.

Publishing settings select the résumé for the username URL and share link. Existing accounts use their default résumé. Choosing a résumé while private does not publish it. When a link is live, the owner must preview and confirm the replacement. Changing the source keeps the username, share token, visibility, and directory preference. Only the linked résumé can update that snapshot.

## Draft protection

Unsaved or saving edits retain their navigation guard. Sign-out checks that guard before leaving the workspace.
The editor does not store or restore unsaved form values across reloads.
Account image and username changes update shared navigation without a document reload.

See [web guidance](../apps/web/AGENTS.md) for implementation ownership.
