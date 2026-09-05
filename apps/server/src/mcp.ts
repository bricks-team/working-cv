import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { graphql } from "graphql";
import { z } from "zod";
import { deleteRuntimeUserData, loadRuntimeAccountExport } from "./account";
import { createAvatarHandler } from "./avatar";
import { revokeUserSessions } from "./auth";
import { createCvImageHandler } from "./cv-image";
import { getDb } from "./db";
import { user } from "./db/schema";
import type { ServerBindings } from "./env";
import { requireAvatarBucket } from "./env";
import { createAuthenticatedContext } from "./graphql/context";
import { schema } from "./graphql/schema";
import { eq } from "drizzle-orm";

export const MCP_ROUTE = "/mcp";
export const MCP_READ_SCOPE = "working-cv:read";
export const MCP_WRITE_SCOPE = "working-cv:write";
export const MCP_SCOPES = [MCP_READ_SCOPE, MCP_WRITE_SCOPE] as const;

interface McpPrincipal {
  scopes: string[];
  userId: string;
}

type OAuthExecutionContext = ExecutionContext<McpPrincipal>;

function jsonResult(value: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
  };
}

function errorResult(message: string) {
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true,
  };
}

function encodeBase64(buffer: ArrayBuffer) {
  let binary = "";
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function requireScope(principal: McpPrincipal, scope: string) {
  if (!principal.scopes.includes(scope)) {
    throw new Error(`The ${scope} permission is required`);
  }
}

async function executeOperation(
  bindings: ServerBindings,
  principal: McpPrincipal,
  source: string,
  variableValues?: Record<string, unknown>,
) {
  const result = await graphql({
    contextValue: await createAuthenticatedContext(bindings, principal.userId),
    schema,
    source,
    variableValues,
  });
  if (result.errors?.length) {
    throw new Error(result.errors.map(({ message }) => message).join("; "));
  }
  return result.data;
}

async function revokeOAuthGrants(
  bindings: ServerBindings,
  userId: string,
  cursor?: string,
): Promise<void> {
  const oauth = bindings.OAUTH_PROVIDER;
  if (!oauth) return;
  const grants = await oauth.listUserGrants(userId, { cursor, limit: 100 });
  await Promise.all(grants.items.map(({ id }) => oauth.revokeGrant(id, userId)));
  if (grants.cursor) await revokeOAuthGrants(bindings, userId, grants.cursor);
}

function registerTools(server: McpServer, bindings: ServerBindings, principal: McpPrincipal) {
  const run = async (scope: string, operation: () => Promise<unknown>) => {
    try {
      requireScope(principal, scope);
      return jsonResult(await operation());
    } catch (error) {
      return errorResult(error instanceof Error ? error.message : "The operation failed");
    }
  };

  server.registerTool(
    "get_cv",
    {
      description:
        "Get the authenticated user's private CV document, public snapshot, username, locale, share token, and view statistics.",
      inputSchema: z.object({
        analyticsDays: z.number().int().min(1).max(90).default(30),
        analyticsFrom: z.iso.date().optional(),
        analyticsHours: z.number().int().min(1).max(168).optional(),
        analyticsTo: z.iso.date().optional(),
      }),
    },
    ({ analyticsDays, analyticsFrom, analyticsHours, analyticsTo }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `query McpGetCv($days: Int!, $from: String, $hours: Int, $to: String) {
            viewer {
              id avatarUrl username preferredLocale shareToken
              document { payload version }
              publicSnapshot { payload version publicUrlEnabled discoverable }
              viewStats(days: $days, from: $from, hours: $hours, to: $to) {
                totalViews windowUniques
                days { day views uniques }
                hours { hour views uniques }
              }
            }
          }`,
          {
            days: analyticsDays,
            from: analyticsFrom,
            hours: analyticsHours,
            to: analyticsTo,
          },
        ),
      ),
  );

  server.registerTool(
    "get_public_cv",
    {
      description: "Get a public CV by username or private share token.",
      inputSchema: z
        .object({ shareToken: z.string().optional(), username: z.string().optional() })
        .refine(({ shareToken, username }) => Boolean(shareToken) !== Boolean(username), {
          message: "Provide exactly one of username or shareToken",
        }),
    },
    ({ shareToken, username }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          shareToken
            ? `query McpGetSharedCv($token: String!) {
                cvByShareToken(token: $token) {
                  id avatarUrl username publicSnapshot { payload version publicUrlEnabled discoverable }
                }
              }`
            : `query McpGetPublicCv($username: String!) {
                cvByUsername(username: $username) {
                  id avatarUrl username publicSnapshot { payload version publicUrlEnabled discoverable }
                }
              }`,
          shareToken ? { token: shareToken } : { username },
        ),
      ),
  );

  server.registerTool(
    "list_discoverable_cvs",
    {
      description: "List public CVs that opted into the Explore directory.",
      inputSchema: z.object({
        cursor: z.string().optional(),
        limit: z.number().int().min(1).max(24).default(24),
      }),
    },
    ({ cursor, limit }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `query McpListDiscoverableCvs($cursor: String, $limit: Int!) {
            discoverableCvs(cursor: $cursor, limit: $limit) {
              items { username avatarUrl displayName headline location }
              nextCursor
            }
          }`,
          { cursor, limit },
        ),
      ),
  );

  server.registerTool(
    "list_recent_cvs",
    {
      description: "List recently updated public CVs.",
      inputSchema: z.object({ limit: z.number().int().min(1).max(15).default(15) }),
    },
    ({ limit }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `query McpListRecentCvs($limit: Int!) {
            recentCvs(limit: $limit) { username avatarUrl displayName headline location }
          }`,
          { limit },
        ),
      ),
  );

  server.registerTool(
    "save_cv",
    {
      description: "Save the authenticated user's private CV document as a JSON object.",
      inputSchema: z.object({ document: z.record(z.string(), z.unknown()) }),
    },
    ({ document }) =>
      run(MCP_WRITE_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpSaveCv($input: CvDocumentInput!) {
            saveDocument(input: $input) { id }
          }`,
          { input: { payload: JSON.stringify(document), version: 1 } },
        ),
      ),
  );

  server.registerTool(
    "publish_cv",
    {
      description:
        "Create or update the public CV snapshot. publicUrlEnabled controls whether the username URL is online.",
      inputSchema: z.object({
        document: z.record(z.string(), z.unknown()),
        displayName: z.string().max(160).optional(),
        headline: z.string().max(160).optional(),
        location: z.string().max(160).optional(),
        publicUrlEnabled: z.boolean().optional(),
      }),
    },
    ({ document, ...summary }) =>
      run(MCP_WRITE_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpPublishCv($input: PublicCvInput!) {
            publishCv(input: $input) {
              id shareToken publicSnapshot { publicUrlEnabled discoverable }
            }
          }`,
          { input: { ...summary, payload: JSON.stringify(document), version: 1 } },
        ),
      ),
  );

  server.registerTool(
    "unpublish_cv",
    { description: "Remove the authenticated user's public CV snapshot." },
    () =>
      run(MCP_WRITE_SCOPE, () =>
        executeOperation(bindings, principal, `mutation McpUnpublishCv { unpublishCv { id } }`),
      ),
  );

  server.registerTool(
    "set_cv_discoverability",
    {
      description: "Show or hide the published CV in the public directory.",
      inputSchema: z.object({ discoverable: z.boolean() }),
    },
    ({ discoverable }) =>
      run(MCP_WRITE_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpSetDiscoverability($discoverable: Boolean!) {
            setCvDiscoverability(discoverable: $discoverable) {
              id publicSnapshot { publicUrlEnabled discoverable }
            }
          }`,
          { discoverable },
        ),
      ),
  );

  server.registerTool(
    "change_username",
    {
      description: "Change the username used by the authenticated user's public CV URL.",
      inputSchema: z.object({ username: z.string().min(3).max(30) }),
    },
    ({ username }) =>
      run(MCP_WRITE_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpChangeUsername($input: UsernameInput!) {
            changeUsername(input: $input) { username }
          }`,
          { input: { username } },
        ),
      ),
  );

  server.registerTool(
    "set_preferred_locale",
    {
      description: "Set the editor language preference.",
      inputSchema: z.object({ locale: z.enum(["auto", "en", "ko", "ja", "zh-Hans", "zh-Hant"]) }),
    },
    ({ locale }) =>
      run(MCP_WRITE_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpSetLocale($locale: String!) {
            setPreferredLocale(locale: $locale) { locale }
          }`,
          { locale },
        ),
      ),
  );

  server.registerTool(
    "rotate_cv_share_token",
    { description: "Invalidate the old private share link and create a new one." },
    () =>
      run(MCP_WRITE_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpRotateShareToken { rotateCvShareToken { id shareToken } }`,
        ),
      ),
  );

  server.registerTool(
    "export_account",
    { description: "Export all data stored for the authenticated working.cv account." },
    () => run(MCP_READ_SCOPE, () => loadRuntimeAccountExport(bindings, principal.userId)),
  );

  server.registerTool(
    "upload_avatar",
    {
      description: "Replace the profile avatar with a base64-encoded PNG, JPEG, or WebP image.",
      inputSchema: z.object({
        base64: z.string().min(1).max(1_400_000),
        contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
      }),
    },
    ({ base64, contentType }) =>
      run(MCP_WRITE_SCOPE, async () => {
        const body = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
        const database = getDb(bindings.DB);
        const handler = createAvatarHandler({
          bucket: requireAvatarBucket(bindings.AVATARS),
          getSession: async () => ({ user: { id: principal.userId } }),
          updateAvatarUrl: async (userId, avatarUrl) => {
            await database
              .update(user)
              .set({ image: avatarUrl, updatedAt: new Date() })
              .where(eq(user.id, userId));
          },
        });
        const response = await handler(
          new Request("https://api.working.cv/api/avatar", {
            body,
            headers: { "content-type": contentType },
            method: "PUT",
          }),
        );
        if (!response.ok) throw new Error(await response.text());
        return response.json();
      }),
  );

  server.registerTool(
    "remove_avatar",
    { description: "Remove the authenticated user's profile avatar." },
    () =>
      run(MCP_WRITE_SCOPE, async () => {
        const database = getDb(bindings.DB);
        const handler = createAvatarHandler({
          bucket: requireAvatarBucket(bindings.AVATARS),
          getSession: async () => ({ user: { id: principal.userId } }),
          updateAvatarUrl: async (userId, avatarUrl) => {
            await database
              .update(user)
              .set({ image: avatarUrl, updatedAt: new Date() })
              .where(eq(user.id, userId));
          },
        });
        const response = await handler(
          new Request("https://api.working.cv/api/avatar", { method: "DELETE" }),
        );
        if (!response.ok) throw new Error(await response.text());
        return { removed: true };
      }),
  );

  server.registerTool(
    "upload_cv_image",
    {
      description: "Upload a base64-encoded WebP image for use in the private CV document.",
      inputSchema: z.object({ base64: z.string().min(1).max(1_050_000) }),
    },
    ({ base64 }) =>
      run(MCP_WRITE_SCOPE, async () => {
        const body = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
        const handler = createCvImageHandler({
          bucket: requireAvatarBucket(bindings.AVATARS),
          getPublicCv: async () => null,
          getSession: async () => ({ user: { id: principal.userId } }),
        });
        const response = await handler(
          new Request("https://api.working.cv/api/cv-images", {
            body,
            headers: { "content-type": "image/webp" },
            method: "POST",
          }),
        );
        if (!response.ok) throw new Error(await response.text());
        return response.json();
      }),
  );

  server.registerTool(
    "get_cv_image",
    {
      description: "Download an image owned by the authenticated user as base64-encoded WebP.",
      inputSchema: z.object({ imageId: z.uuid() }),
    },
    ({ imageId }) =>
      run(MCP_READ_SCOPE, async () => {
        const handler = createCvImageHandler({
          bucket: requireAvatarBucket(bindings.AVATARS),
          getPublicCv: async () => null,
          getSession: async () => ({ user: { id: principal.userId } }),
        });
        const response = await handler(
          new Request(`https://api.working.cv/api/cv-images/${encodeURIComponent(imageId)}`),
        );
        if (!response.ok) throw new Error(await response.text());
        return {
          base64: encodeBase64(await response.arrayBuffer()),
          contentType: response.headers.get("content-type") ?? "image/webp",
        };
      }),
  );

  server.registerTool(
    "remove_cv_image",
    {
      description: "Remove an image owned by the authenticated user from CV storage.",
      inputSchema: z.object({ imageId: z.uuid() }),
    },
    ({ imageId }) =>
      run(MCP_WRITE_SCOPE, async () => {
        const handler = createCvImageHandler({
          bucket: requireAvatarBucket(bindings.AVATARS),
          getPublicCv: async () => null,
          getSession: async () => ({ user: { id: principal.userId } }),
        });
        const response = await handler(
          new Request(`https://api.working.cv/api/cv-images/${encodeURIComponent(imageId)}`, {
            method: "DELETE",
          }),
        );
        if (!response.ok) throw new Error(await response.text());
        return { removed: true };
      }),
  );

  server.registerTool(
    "delete_account",
    {
      description: "Permanently delete the authenticated account and all of its data.",
      inputSchema: z.object({ confirmation: z.literal("DELETE MY WORKING.CV ACCOUNT") }),
      annotations: { destructiveHint: true },
    },
    () =>
      run(MCP_WRITE_SCOPE, async () => {
        await revokeUserSessions(bindings, principal.userId);
        await revokeOAuthGrants(bindings, principal.userId);
        await deleteRuntimeUserData(bindings, principal.userId);
        return { deleted: true };
      }),
  );

  const directoryInput = z.object({
    locale: z.enum(["en", "ko", "ja", "zh-Hans", "zh-Hant"]).default("en"),
    search: z.string().min(2).max(80),
  });
  server.registerTool(
    "search_companies",
    {
      description: "Search the company directory for canonical CV entries.",
      inputSchema: directoryInput,
    },
    ({ locale, search }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `query McpSearchCompanies($locale: String!, $search: String!) {
            companies(locale: $locale, search: $search) {
              id name localName englishName websiteUrl logoUrl
            }
          }`,
          { locale, search },
        ),
      ),
  );
  server.registerTool(
    "search_schools",
    {
      description: "Search the school directory for canonical CV entries.",
      inputSchema: directoryInput,
    },
    ({ locale, search }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `query McpSearchSchools($locale: String!, $search: String!) {
            schools(locale: $locale, search: $search) {
              id name localName englishName websiteUrl
            }
          }`,
          { locale, search },
        ),
      ),
  );
}

function createServer(bindings: ServerBindings, principal: McpPrincipal) {
  const server = new McpServer(
    { name: "working.cv", version: "1.0.0" },
    {
      instructions:
        "Use get_cv before editing. save_cv updates the private editor document; publish_cv separately updates the public snapshot and can enable its username URL. Ask the user before publishing, changing visibility, rotating a share token, removing media, or deleting the account. Account deletion is permanent.",
    },
  );
  registerTools(server, bindings, principal);
  return server;
}

export const mcpApiHandler = {
  fetch(request, bindings, executionContext) {
    const principal = (executionContext as OAuthExecutionContext).props;
    if (!principal?.userId || !Array.isArray(principal.scopes)) {
      return new Response("Unauthorized", { status: 401 });
    }
    return createMcpHandler(() => createServer(bindings, principal)).fetch(request);
  },
} satisfies Pick<Required<ExportedHandler<ServerBindings>>, "fetch">;
