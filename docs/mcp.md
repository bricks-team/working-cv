# MCP connection

The server provides Streamable HTTP at `https://api.working.cv/mcp`.
Use a client that supports Streamable HTTP and OAuth. To approve an OAuth 2.1 connection, sign in and approve the requested permissions.
Clients receive working.cv access tokens, not web-session or social-login tokens.
If you have not accepted the current terms and privacy policy, complete onboarding before you approve the connection.

## Connect a client

For Codex, add the server and authenticate in a browser:

```sh
codex mcp add working-cv --url https://api.working.cv/mcp
codex mcp login working-cv
```

For Claude Code, add the server and authenticate through `/mcp`:

```sh
claude mcp add --transport http working-cv https://api.working.cv/mcp
```

For another client, select Streamable HTTP and enter the same URL.
Locally, use `http://localhost:8787/mcp` and run the web application for login and authorization callbacks.

## Permissions

| Scope                       | Access                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `working-cv:read`           | Private CV, publication state, statistics, export, images, and directory search    |
| `working-cv:edit`           | Save private CVs, upload images, change username and language                      |
| `working-cv:publish`        | Publication, public URLs, discovery, and share-token rotation                      |
| `working-cv:media-delete`   | Delete unreferenced profile and CV images                                          |
| `working-cv:account-delete` | Delete the account with the additional `DELETE MY WORKING.CV ACCOUNT` confirmation |

The approval page grants requested read and edit permissions by default.
If the client requests publication, media deletion, or account deletion, select each permission separately.
To change permissions, reconnect the client and select the required options.
Existing grants keep their scopes until the user reconnects or revokes them.

Tools check the token's current scopes. If issuance or refresh reduces those scopes, the token loses its earlier permissions.
In an owner session, use `viewer.connections` to inspect connections. Use `revokeOAuthConnection` to revoke a connection.
The web MCP page provides setup instructions, not connection management.

Deletion blocks access before external cleanup. Failed cleanup retries every 15 minutes.
`status: "pending"` means the server accepted the request but cleanup is incomplete.
See [operations](OPERATIONS.md) for cleanup and recovery constraints.

## Read, save, and publish

1. Read the document and `revision` with `get_cv`.
2. Save the edited document with `save_cv` and `expectedRevision`.
3. For a first save, use `expectedRevision: 0`.
4. On `CONFLICT`, read the latest document. Merge the changes, then retry the save.

Omit `resumeId` to read or save the default résumé. For a named résumé, pass its ID from `savedVersions` to both tools. Only the résumé selected in account publishing settings can publish. Read its `publicationResumeId` and pass the same ID to `get_cv` and `publish_cv`; a null source means the default.

`save_cv` changes only the private document.
`publish_cv` requires the saved `expectedRevision`, explicit `publicUrlEnabled`, and the last observed `expectedPublication`.
The publication value contains `shareToken` and `publicUrlEnabled`, or `null` for a private CV.
Older public CVs can have a null share token without being private.
If publication or the share token changes, read the latest state and obtain approval again.
The server extracts public fields from the saved document. Do not send a separate public body.

Agents can use `https://working.cv/llms.txt` for connection details and tool categories.
MCP `tools/list` defines exact tool inputs.
