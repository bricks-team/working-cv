export const MCP_ROUTE = "/mcp";
export const MCP_READ_SCOPE = "working-cv:read";
export const MCP_EDIT_SCOPE = "working-cv:edit";
export const MCP_PUBLISH_SCOPE = "working-cv:publish";
export const MCP_MEDIA_DELETE_SCOPE = "working-cv:media-delete";
export const MCP_ACCOUNT_DELETE_SCOPE = "working-cv:account-delete";

export const MCP_PERMISSIONS = [
  {
    scope: MCP_READ_SCOPE,
    title: "Read your working.cv data",
    description: "View your private CV, publication settings, analytics, and account export.",
  },
  {
    scope: MCP_EDIT_SCOPE,
    title: "Edit your private CV",
    description: "Save private edits, upload images, and change your username and language.",
  },
  {
    scope: MCP_PUBLISH_SCOPE,
    title: "Manage publication and sharing",
    description: "Publish or unpublish your CV, change visibility, and rotate sharing links.",
  },
  {
    scope: MCP_MEDIA_DELETE_SCOPE,
    title: "Delete your images",
    description: "Remove your profile avatar and CV images.",
  },
  {
    scope: MCP_ACCOUNT_DELETE_SCOPE,
    title: "Permanently delete your account",
    description: "Delete your account, CVs, images, and connected app approvals.",
  },
] as const;

export const MCP_SCOPES = MCP_PERMISSIONS.map(({ scope }) => scope);
