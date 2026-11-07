# MCP connection

The server provides Streamable HTTP at `https://api.working.cv/mcp`.
Clients need Streamable HTTP and OAuth. OAuth 2.1 requires a working.cv account and explicit permission approval.
Clients receive working.cv access tokens, not web-session or social-login tokens.
Users without a current terms and privacy acceptance complete onboarding before approving the connection.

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
Publishing, media deletion, and account deletion each require separate selection when requested.
To change permissions, reconnect the client and select the required options.
Existing grants keep their scopes until the user reconnects or revokes them.

Tools check the token's current scopes. Reduced scopes at issuance or refresh do not retain earlier permissions.
Owner-session GraphQL provides `viewer.connections` and `revokeOAuthConnection` to inspect and revoke connections.
The web MCP page provides setup instructions, not connection management.

Deletion blocks access before external cleanup. Failed cleanup retries every 15 minutes.
`status: "pending"` means the server accepted the request but cleanup is incomplete.
See [operations](OPERATIONS.md) for cleanup and recovery constraints.

## Read, save, and publish

1. Read the document and `revision` with `get_cv`.
2. Save the edited document with `save_cv` and `expectedRevision`.
3. For a first save, use `expectedRevision: 0`.
4. On `CONFLICT`, read the latest document and merge the changes before retrying.

`save_cv` changes only the private document.
`publish_cv` requires the saved `expectedRevision`, explicit `publicUrlEnabled`, and the last observed `expectedPublication`.
The publication value contains `shareToken` and `publicUrlEnabled`, or `null` for a private CV.
If publication or the share token changes, read the latest state and obtain approval again.
The server extracts public fields from the saved document. Do not send a separate public body.

Agents can use `https://working.cv/llms.txt` for connection details and tool categories.
MCP `tools/list` defines exact tool inputs.
