import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { graphql } from "graphql";
import { maskError } from "graphql-yoga";
import { z } from "zod";
import { cvDocumentSchema } from "@working-cv/cv-document";
import { deleteRuntimeUserData, loadRuntimeAccountExport } from "~/account/handler";
import { createAvatarHandler } from "~/media/avatar/handler";
import { createRuntimeAvatarLifecycle } from "~/media/avatar/lifecycle";
import { isActiveUser } from "~/auth/auth";
import { createCvImageHandler, createRuntimeCvImageLifecycle } from "~/media/cv-image/handler";
import { getReadableCvImage } from "~/media/cv-image/lifecycle";
import { getDb } from "~/db/index";
import type { ServerBindings } from "~/platform/env";
import { createGuardedMediaBucket } from "~/media/write-service";
import { createAuthenticatedContext } from "~/graphql/context";
import { schema } from "~/graphql/schema";
import { recordRuntimeOAuthUsage } from "~/oauth/connections";
import {
  MCP_ACCOUNT_DELETE_SCOPE,
  MCP_EDIT_SCOPE,
  MCP_MEDIA_DELETE_SCOPE,
  MCP_PUBLISH_SCOPE,
  MCP_READ_SCOPE,
  type MCP_SCOPES,
} from "~/oauth/permissions";

interface McpPrincipal {
  scopes: string[];
  userId: string;
}

class PublicToolError extends Error {}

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
    throw new PublicToolError(
      result.errors
        .map((error) => {
          const masked = maskError(error, "The operation failed", false);
          if (masked !== error) return masked.message;
          const { code } = error.extensions;
          return typeof code === "string" ? `${code}: ${error.message}` : error.message;
        })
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
  const run = async (scope: (typeof MCP_SCOPES)[number], operation: () => Promise<unknown>) => {
    try {
      if (!principal.scopes.includes(scope)) {
        throw new PublicToolError(`The ${scope} permission is required`);
      }
      return jsonResult(await operation());
    } catch (error) {
      return errorResult(error instanceof PublicToolError ? error.message : "The operation failed");
    }
  };
  const getSession = async () => ({ user: { id: principal.userId } });
  const createOwnerAvatarHandler = () =>
    createAvatarHandler({
      source: "mcp",
      accountIsActive,
      bucket: createGuardedMediaBucket(bindings, accountIsActive),
      getSession,
      lifecycle: createRuntimeAvatarLifecycle(bindings, accountIsActive),
    });
  const createOwnerCvImageHandler = () =>
    createCvImageHandler({
      isActiveUser: accountIsActive,
      bucket: createGuardedMediaBucket(bindings, accountIsActive),
      getPublicCv: async () => null,
      getSharedCv: async () => null,
      lifecycle: createRuntimeCvImageLifecycle(bindings),
      getImage: (userId, requestedImageId) =>
        getReadableCvImage(getDb(bindings.DB), userId, requestedImageId),
      getSession,
    });

  server.registerTool(
    "get_cv",
    {
      annotations: { readOnlyHint: true },
      description:
        "Read a private résumé (default if omitted), IDs, publication and UTC stats. Use days (default 30), hours or an inclusive date pair.",
      inputSchema: z
        .strictObject({
          analyticsDays: z.number().int().min(1).max(90).optional(),
          analyticsFrom: z.iso.date().optional(),
          analyticsHours: z.number().int().min(1).max(48).optional(),
          analyticsTo: z.iso.date().optional(),
          resumeId: z.string().optional(),
        })
        .refine(
          ({ analyticsDays, analyticsFrom, analyticsHours, analyticsTo }) =>
            (analyticsFrom === undefined) === (analyticsTo === undefined) &&
            [analyticsDays, analyticsFrom, analyticsHours].filter((value) => value !== undefined)
              .length <= 1,
          {
            message: "Choose analyticsDays, analyticsHours, or both analyticsFrom and analyticsTo",
          },
        ),
    },
    ({ analyticsDays, analyticsFrom, analyticsHours, analyticsTo, resumeId }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `query McpGetCv($days: Int, $from: String, $hours: Int, $to: String, $resumeId: ID) {
            viewer {
              id avatarUrl username preferredLocale shareToken
              publicationResumeId savedVersions { id name }
              document(resumeId: $resumeId) { payload revision version }
              publicSnapshot { payload version publicUrlEnabled discoverable }
              viewStats(days: $days, from: $from, hours: $hours, to: $to) {
                asOf from to totalViews windowUniques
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
            resumeId,
          },
        ),
      ),
  );

  server.registerTool(
    "get_public_cv",
    {
      annotations: { readOnlyHint: true },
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
      annotations: { readOnlyHint: true },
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
              items { username avatarUrl displayName headline }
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
      annotations: { readOnlyHint: true },
      description: "List recently updated public CVs.",
      inputSchema: z.object({ limit: z.number().int().min(1).max(15).default(15) }),
    },
    ({ limit }) =>
      run(MCP_READ_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `query McpListRecentCvs($limit: Int!) {
            recentCvs(limit: $limit) { username avatarUrl displayName headline }
          }`,
          { limit },
        ),
      ),
  );

  server.registerTool(
    "save_cv",
    {
      description:
        "Save the complete private document at the get_cv revision (0 if new). Omit resumeId for the default.",
      inputSchema: z.strictObject({
        document: cvDocumentSchema,
        resumeId: z.string().optional(),
        expectedRevision: z.number().int().min(0),
      }),
    },
    ({ document, expectedRevision, resumeId }) =>
      run(MCP_EDIT_SCOPE, () =>
        executeOperation(
          bindings,
          principal,
          `mutation McpSaveCv($input: CvDocumentInput!, $resumeId: ID) {
            saveDocument(input: $input, resumeId: $resumeId) { id document(resumeId: $resumeId) { revision } }
          }`,
          { input: { expectedRevision, payload: JSON.stringify(document), version: 1 }, resumeId },
        ),
      ),
  );

  server.registerTool(
    "publish_cv",
    {
      annotations: { destructiveHint: true },
      description:
        "Publish visible sections of publicationResumeId using get_cv state (null when private). publicUrlEnabled enables the username URL.",
      inputSchema: z.strictObject({
        expectedRevision: z.number().int().min(1),
        resumeId: z.string().optional(),
        publicUrlEnabled: z.boolean(),
        expectedPublication: z
          .object({ shareToken: z.string().nullable(), publicUrlEnabled: z.boolean() })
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
    {
      annotations: { destructiveHint: true },
      description: "Remove the authenticated user's public CV snapshot.",
    },
    () =>
      run(MCP_PUBLISH_SCOPE, () =>
        executeOperation(bindings, principal, `mutation McpUnpublishCv { unpublishCv { id } }`),
      ),
  );

  server.registerTool(
    "set_cv_discoverability",
    {
      annotations: { destructiveHint: true },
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
      annotations: { destructiveHint: true },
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
    {
      annotations: { destructiveHint: true },
      description: "Invalidate the old private share link and create a new one.",
    },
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
      annotations: { readOnlyHint: true },
      description:
        "Export the account manifest, CV, revision and copy summaries, and image IDs. Fetch bytes via get_cv_image.",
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
      annotations: { destructiveHint: true },
      description: "Replace the profile avatar with a base64-encoded PNG, JPEG, or WebP image.",
      inputSchema: z.object({
        base64: z.string().min(1).max(1_400_000),
        contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
      }),
    },
    ({ base64, contentType }) =>
      run(MCP_EDIT_SCOPE, async () => {
        const body = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
        const handler = createOwnerAvatarHandler();
        const response = await handler(
          new Request("https://api.working.cv/api/avatar", {
            body,
            headers: { "content-type": contentType },
            method: "PUT",
          }),
        );
        if (!response.ok) throw new PublicToolError(await response.text());
        return response.json();
      }),
  );

  server.registerTool(
    "remove_avatar",
    {
      annotations: { destructiveHint: true },
      description: "Remove the authenticated user's profile avatar.",
    },
    () =>
      run(MCP_MEDIA_DELETE_SCOPE, async () => {
        const handler = createOwnerAvatarHandler();
        const response = await handler(
          new Request("https://api.working.cv/api/avatar", { method: "DELETE" }),
        );
        if (!response.ok) throw new PublicToolError(await response.text());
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
        const handler = createOwnerCvImageHandler();
        const response = await handler(
          new Request("https://api.working.cv/api/cv-images", {
            body,
            headers: { "content-type": "image/webp" },
            method: "POST",
          }),
        );
        if (!response.ok) throw new PublicToolError(await response.text());
        return response.json();
      }),
  );

  server.registerTool(
    "get_cv_image",
    {
      annotations: { readOnlyHint: true },
      description: "Download an image owned by the authenticated user as base64-encoded WebP.",
      inputSchema: z.object({ imageId: z.uuid() }),
    },
    ({ imageId }) =>
      run(MCP_READ_SCOPE, async () => {
        const handler = createOwnerCvImageHandler();
        const response = await handler(
          new Request(`https://api.working.cv/api/cv-images/${encodeURIComponent(imageId)}`),
        );
        if (!response.ok) throw new PublicToolError(await response.text());
        return {
          base64: encodeBase64(await response.arrayBuffer()),
          contentType: response.headers.get("content-type") ?? "image/webp",
        };
      }),
  );

  server.registerTool(
    "remove_cv_image",
    {
      annotations: { destructiveHint: true },
      description: "Remove a CV image. Pending means deletion waits for the last reference.",
      inputSchema: z.object({ imageId: z.uuid() }),
    },
    ({ imageId }) =>
      run(MCP_MEDIA_DELETE_SCOPE, async () => {
        const handler = createOwnerCvImageHandler();
        const response = await handler(
          new Request(`https://api.working.cv/api/cv-images/${encodeURIComponent(imageId)}`, {
            method: "DELETE",
          }),
        );
        if (!response.ok) throw new PublicToolError(await response.text());
        if (response.status === 202) return response.json();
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
      annotations: { readOnlyHint: true },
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
      annotations: { readOnlyHint: true },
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
        "Preserve unrelated edits. Explain visibility and confirm publication, withdrawal, listing, username changes, link rotation, media removal or permanent account deletion before acting. Reconfirm after conflicts.",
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
