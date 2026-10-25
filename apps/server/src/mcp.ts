import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { graphql } from "graphql";
import { z } from "zod";
import { cvDocumentSchema } from "@working-cv/cv-document";
import { deleteRuntimeUserData, loadRuntimeAccountExport } from "./account";
import { createAvatarHandler } from "./avatar";
import { createRuntimeAvatarLifecycle } from "./avatar-lifecycle";
import { isActiveUser } from "./auth";
import { createCvImageHandler, createRuntimeCvImageLifecycle } from "./cv-image";
import { getReadableCvImage } from "./cv-image-lifecycle";
import { getDb } from "./db";
import type { ServerBindings } from "./env";
import { createGuardedMediaBucket } from "./media-write";
import { createAuthenticatedContext } from "./graphql/context";
import { schema } from "./graphql/schema";
import { recordRuntimeOAuthUsage } from "./oauth-connections";
import {
  MCP_ACCOUNT_DELETE_SCOPE,
  MCP_EDIT_SCOPE,
  MCP_MEDIA_DELETE_SCOPE,
  MCP_PUBLISH_SCOPE,
  MCP_READ_SCOPE,
} from "./oauth-permissions";

interface McpPrincipal {
  scopes: string[];
  userId: string;
}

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
    throw new Error(
      result.errors
        .map(({ extensions, message }) =>
          typeof extensions.code === "string" ? `${extensions.code}: ${message}` : message,
        )
        .join("; "),
    );
  }
  return result.data;
}

function registerTools(
  server: McpServer,
  bindings: ServerBindings,
  principal: McpPrincipal,
  accountIsActive: (userId: string) => Promise<boolean>,
) {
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
        analyticsHours: z.number().int().min(1).max(48).optional(),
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
              document { payload revision version }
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
      description:
        "Save a validated private CV document using the revision returned by get_cv. Use revision 0 for the first save. A conflict requires reading and merging the current document.",
      inputSchema: z.object({
        document: cvDocumentSchema,
        expectedRevision: z.number().int().min(0),
      }),
    },
    ({ document, expectedRevision }) =>
      run(MCP_EDIT_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpSaveCv($input: CvDocumentInput!) {
            saveDocument(input: $input) { id document { revision } }
          }`,
          { input: { expectedRevision, payload: JSON.stringify(document), version: 1 } },
        ),
      ),
  );

  server.registerTool(
    "publish_cv",
    {
      description:
        "Publish the saved private document at expectedRevision. Supply expectedPublication from get_cv (shareToken and publicUrlEnabled), or null when private. Hidden sections are excluded. publicUrlEnabled controls whether the username URL is online.",
      inputSchema: z.object({
        expectedRevision: z.number().int().min(1),
        publicUrlEnabled: z.boolean(),
        expectedPublication: z
          .object({ shareToken: z.string(), publicUrlEnabled: z.boolean() })
          .nullable(),
      }),
    },
    (input) =>
      run(MCP_PUBLISH_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpPublishCv($input: PublicCvInput!) {
            publishCv(input: $input) {
              id shareToken publicSnapshot { publicUrlEnabled discoverable }
            }
          }`,
          { input },
        ),
      ),
  );

  server.registerTool(
    "unpublish_cv",
    { description: "Remove the authenticated user's public CV snapshot." },
    () =>
      run(MCP_PUBLISH_SCOPE, () =>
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
      run(MCP_PUBLISH_SCOPE, () =>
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
      run(MCP_EDIT_SCOPE, () =>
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
      run(MCP_EDIT_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpSetLocale($locale: String!) {
            setPreferredLocale(locale: $locale) { locale: preferredLocale }
          }`,
          { locale },
        ),
      ),
  );

  server.registerTool(
    "rotate_cv_share_token",
    { description: "Invalidate the old private share link and create a new one." },
    () =>
      run(MCP_PUBLISH_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpRotateShareToken { rotateCvShareToken { id shareToken } }`,
        ),
      ),
  );

  server.registerTool(
    "export_account",
    {
      description:
        "Export the account manifest, current CV, revision summaries, saved-version summaries, and image IDs. Download image bytes with get_cv_image; the web account export includes the full portable backup.",
    },
    () =>
      run(
        MCP_READ_SCOPE,
        async () => (await loadRuntimeAccountExport(bindings, principal.userId))?.data ?? null,
      ),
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
      run(MCP_EDIT_SCOPE, async () => {
        const body = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
        const handler = createAvatarHandler({
          accountIsActive,
          bucket: createGuardedMediaBucket(bindings, accountIsActive),
          getSession: async () => ({ user: { id: principal.userId } }),
          lifecycle: createRuntimeAvatarLifecycle(bindings, accountIsActive),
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
      run(MCP_MEDIA_DELETE_SCOPE, async () => {
        const handler = createAvatarHandler({
          accountIsActive,
          bucket: createGuardedMediaBucket(bindings, accountIsActive),
          getSession: async () => ({ user: { id: principal.userId } }),
          lifecycle: createRuntimeAvatarLifecycle(bindings, accountIsActive),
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
      run(MCP_EDIT_SCOPE, async () => {
        const body = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
        const handler = createCvImageHandler({
          isActiveUser: accountIsActive,
          bucket: createGuardedMediaBucket(bindings, accountIsActive),
          getPublicCv: async () => null,
          getSharedCv: async () => null,
          lifecycle: createRuntimeCvImageLifecycle(bindings),
          getImage: (userId, requestedImageId) =>
            getReadableCvImage(getDb(bindings.DB), userId, requestedImageId),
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
          isActiveUser: accountIsActive,
          bucket: createGuardedMediaBucket(bindings, accountIsActive),
          getPublicCv: async () => null,
          getSharedCv: async () => null,
          lifecycle: createRuntimeCvImageLifecycle(bindings),
          getImage: (userId, requestedImageId) =>
            getReadableCvImage(getDb(bindings.DB), userId, requestedImageId),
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
      run(MCP_MEDIA_DELETE_SCOPE, async () => {
        const handler = createCvImageHandler({
          isActiveUser: accountIsActive,
          bucket: createGuardedMediaBucket(bindings, accountIsActive),
          getPublicCv: async () => null,
          getSharedCv: async () => null,
          lifecycle: createRuntimeCvImageLifecycle(bindings),
          getImage: (userId, requestedImageId) =>
            getReadableCvImage(getDb(bindings.DB), userId, requestedImageId),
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
      run(MCP_ACCOUNT_DELETE_SCOPE, async () => {
        return deleteRuntimeUserData(bindings, principal.userId);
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

function createServer(
  bindings: ServerBindings,
  principal: McpPrincipal,
  accountIsActive: (userId: string) => Promise<boolean>,
) {
  const server = new McpServer(
    { name: "working.cv", version: "1.0.0" },
    {
      instructions:
        "Use get_cv before editing and pass its document revision as expectedRevision to save_cv; use 0 for the first save. Read and merge after a CONFLICT instead of overwriting newer changes. publish_cv publishes the saved document at expectedRevision and can enable its username URL. Ask the user before publishing, changing visibility, rotating a share token, removing media, or deleting the account. Account deletion is permanent.",
    },
  );
  registerTools(server, bindings, principal, accountIsActive);
  return server;
}

export function createMcpApiHandler({
  accountIsActive = isActiveUser,
  recordUsage = recordRuntimeOAuthUsage,
} = {}) {
  return {
    async fetch(request, bindings, executionContext) {
      const authorization = request.headers.get("authorization");
      if (!authorization?.startsWith("Bearer ") || !bindings.OAUTH_PROVIDER) {
        return new Response("Unauthorized", { status: 401 });
      }
      const token = await bindings.OAUTH_PROVIDER.unwrapToken<{ userId: string }>(
        authorization.slice(7),
      );
      if (
        !token ||
        token.userId !== token.grant.props?.userId ||
        !(await accountIsActive(bindings, token.userId))
      ) {
        return new Response("Unauthorized", { status: 401 });
      }
      const principal = { scopes: token.scope, userId: token.userId };
      executionContext.waitUntil(
        recordUsage(bindings, token.userId, token.grantId).catch(() => {
          console.error("OAuth connection usage could not be recorded");
        }),
      );
      return createMcpHandler(() =>
        createServer(bindings, principal, (userId) => accountIsActive(bindings, userId)),
      ).fetch(request);
    },
  } satisfies Pick<Required<ExportedHandler<ServerBindings>>, "fetch">;
}

export const mcpApiHandler = createMcpApiHandler();
