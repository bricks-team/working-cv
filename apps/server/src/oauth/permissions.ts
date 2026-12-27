export const MCP_ROUTE = "/mcp";
export const MCP_READ_SCOPE = "working-cv:read";
export const MCP_EDIT_SCOPE = "working-cv:edit";
export const MCP_PUBLISH_SCOPE = "working-cv:publish";
export const MCP_MEDIA_DELETE_SCOPE = "working-cv:media-delete";
export const MCP_ACCOUNT_DELETE_SCOPE = "working-cv:account-delete";

export const MCP_SCOPES = [
  MCP_READ_SCOPE,
  MCP_EDIT_SCOPE,
  MCP_PUBLISH_SCOPE,
  MCP_MEDIA_DELETE_SCOPE,
  MCP_ACCOUNT_DELETE_SCOPE,
] as const;

type McpScope = (typeof MCP_SCOPES)[number];
const mcpScopes: ReadonlySet<string> = new Set(MCP_SCOPES);

export function resolveMcpConsentScopes(
  requestedScopes: readonly string[],
  selectedScopes?: readonly FormDataEntryValue[],
) {
  const defaultScopes = requestedScopes.length === 0;
  return (defaultScopes ? [MCP_READ_SCOPE, MCP_EDIT_SCOPE] : requestedScopes)
    .filter((scope): scope is McpScope => mcpScopes.has(scope))
    .map((scope) => {
      const required = scope === MCP_READ_SCOPE || (scope === MCP_EDIT_SCOPE && !defaultScopes);
      return { scope, required, checked: scope === MCP_EDIT_SCOPE && defaultScopes };
    })
    .filter(({ scope, required }) => !selectedScopes || required || selectedScopes.includes(scope));
}
