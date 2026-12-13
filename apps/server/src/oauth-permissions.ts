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

const mcpScopes = new Set<string>(MCP_SCOPES);

export function resolveRequestedMcpScopes(scope: readonly string[]) {
  const requested = scope.length === 0 ? [MCP_READ_SCOPE, MCP_EDIT_SCOPE] : scope;
  return requested.filter((item) => mcpScopes.has(item));
}
