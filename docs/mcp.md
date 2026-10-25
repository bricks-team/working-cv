# MCP connection

The remote server provides Streamable HTTP at `https://api.working.cv/mcp`.
Clients need Streamable HTTP and OAuth support. OAuth 2.1 uses the existing working.cv account and explicit permission approval.
Clients receive working.cv access tokens rather than web-session or social-login tokens.

## Connect a client

For Codex, add the server and start browser authentication:

```sh
codex mcp add working-cv --url https://api.working.cv/mcp
codex mcp login working-cv
```

For Claude Code, add the server, then authenticate through its interactive `/mcp` menu:

```sh
claude mcp add --transport http working-cv https://api.working.cv/mcp
```

For another client, select Streamable HTTP and enter the same URL.
Local development uses `http://localhost:8787/mcp`. Run the local web application for login and authorization callbacks.

## Permissions

| Scope                       | Access                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `working-cv:read`           | Private CV, publication state, statistics, export, images, and directory search    |
| `working-cv:edit`           | Save private CVs, upload images, change username and language                      |
| `working-cv:publish`        | Publication, public URLs, discovery, and share-token rotation                      |
| `working-cv:media-delete`   | Delete unreferenced profile and CV images                                          |
| `working-cv:account-delete` | Delete the account with the additional `DELETE MY WORKING.CV ACCOUNT` confirmation |

Tools check the token's actual scopes. Reduced scopes at issuance or refresh do not retain earlier permissions.
Owner-session GraphQL provides `viewer.connections` and `revokeOAuthConnection` for connected-app inspection and revocation.
The web MCP page provides setup instructions. It has no connected-app management interface.

Deletion blocks access before external cleanup. Failed cleanup retries every 15 minutes.
A `status: "pending"` response means the request was accepted and cleanup remains incomplete.
See [operations](OPERATIONS.md) for cleanup and recovery constraints.

## Read, save, and publish

1. Read the document and `revision` with `get_cv`.
2. Save the edited document with `save_cv` and `expectedRevision`.
3. For a first save, use `expectedRevision: 0`.
4. On `CONFLICT`, read the latest document and merge the user's changes before retrying.

`save_cv` changes only the private document.
`publish_cv` requires the saved `expectedRevision`, explicit `publicUrlEnabled`, and the last observed `expectedPublication`.
The publication value contains `shareToken` and `publicUrlEnabled`, or `null` for a private CV.
If publication or the share token changes, read the latest state and obtain approval again.
The server extracts public fields from the saved document. Do not send a separate public body.

Agents can start at `https://working.cv/llms.txt` for connection details and tool categories.
The MCP `tools/list` response defines exact tool inputs.
