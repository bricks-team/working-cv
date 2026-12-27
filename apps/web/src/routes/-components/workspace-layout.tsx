import { parseCvDocumentPayload, type CvSectionLayout } from "@working-cv/cv-document";
import { Button, EmptyState } from "@working-cv/design-system";
import { RelayEnvironmentProvider, useLazyLoadQuery } from "react-relay";
import DashboardQueryRequest, { type DashboardQuery } from "~/__generated__/DashboardQuery.graphql";
import {
  CatchBoundary,
  ClientOnly,
  getRouteApi,
  Link,
  Outlet,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { Suspense, useMemo, useReducer, useState, type ReactNode } from "react";
import { MyCvPending } from "./my-cv-pending";
import { ErrorContent } from "~/components/error-content";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import type { ResumeSelectorData } from "../dashboard/-components/resume-selector";
import { signOut } from "~/lib/auth-client";
import type { ServerSession } from "~/lib/browser-api/client";
import { defaultCvAppearance } from "~/lib/cv-appearance";
import { createEnvironment } from "~/lib/relay/environment";
import { DashboardShell } from "../dashboard/-components/dashboard-shell";
import {
  getDashboardShellActions,
  getDashboardShellLabels,
} from "../dashboard/-components/dashboard-shell-config";
import {
  EditorChangesProvider,
  useLeaveGuard,
  useResetChanges,
} from "../dashboard/-components/editor-changes";
import {
  getActiveSection,
  resolveDashboardSection,
  type DashboardSection,
} from "../dashboard/-components/dashboard-sections";
import { DashboardPanelSkeleton } from "../dashboard/-components/dashboard-skeleton";
import { isAccountSettings } from "../dashboard/-components/settings-tabs";
import {
  WorkspaceIdentityContext,
  WorkspaceProfileContext,
  type WorkspaceIdentity,
} from "../dashboard/-hooks/use-workspace-identity";

const workspaceRoute = getRouteApi("/_workspace");

export function WorkspaceLayout() {
  const { session } = workspaceRoute.useLoaderData();
  return <UserWorkspace key={session.user.id} user={session.user} />;
}

function UserWorkspace({ user }: { readonly user: ServerSession["user"] }) {
  const { resume } = workspaceRoute.useSearch();
  const [environment] = useState(createEnvironment);
  const [fetchKey, retry] = useReducer((count: number) => count + 1, 0);
  const [identity, updateIdentity] = useReducer(
    (current: WorkspaceIdentity, patch: Partial<WorkspaceIdentity>) => ({ ...current, ...patch }),
    { avatarUrl: user.image ?? undefined, handle: user.username ?? "" },
  );
  const fallback = <WorkspaceShell identity={identity} loading />;
  return (
    <RelayEnvironmentProvider environment={environment}>
      <WorkspaceIdentityContext value={updateIdentity}>
        <EditorChangesProvider>
          <ClientOnly fallback={fallback}>
            <CatchBoundary
              errorComponent={({ reset }) => (
                <ErrorContent
                  retry={() => {
                    retry();
                    reset();
                  }}
                />
              )}
              getResetKey={() => resume}
            >
              <Suspense fallback={fallback}>
                <WorkspaceNavigation fetchKey={fetchKey} identity={identity} resume={resume} />
              </Suspense>
            </CatchBoundary>
          </ClientOnly>
        </EditorChangesProvider>
      </WorkspaceIdentityContext>
    </RelayEnvironmentProvider>
  );
}

function WorkspaceNavigation({
  fetchKey,
  identity,
  resume,
}: {
  readonly fetchKey: number;
  readonly identity: WorkspaceIdentity;
  readonly resume?: string;
}) {
  const editing = useRouterState({
    select: ({ location }) => location.pathname === routes.dashboard,
  });
  const data = useLazyLoadQuery<DashboardQuery>(
    DashboardQueryRequest,
    { resumeId: resume },
    { fetchKey: `${fetchKey}:${editing}`, fetchPolicy: "store-and-network" },
  );
  const stored = data.viewer?.document;
  const payload = stored?.payload;
  const version = stored?.version;
  const parsed = useMemo(
    () =>
      payload !== undefined && version !== undefined
        ? {
            payload,
            version,
            document: parseCvDocumentPayload(payload, version),
          }
        : undefined,
    [payload, version],
  );
  const document = parsed?.document;
  const previewDocument =
    document?.profile ||
    document?.positions.length ||
    document?.projects.length ||
    document?.educations.length ||
    document?.certifications.length ||
    document?.awards.length ||
    document?.papers.length
      ? document
      : undefined;
  return (
    <WorkspaceProfileContext
      value={{
        ...identity,
        previewDocument,
        parsed,
        publicationResumeId: data.viewer?.publicationResumeId ?? undefined,
      }}
    >
      <WorkspaceShell
        identity={identity}
        resumeSelector={{
          currentName: resume
            ? data.viewer?.savedVersions.find(({ id }) => id === resume)?.name
            : m.workspace_resume_default(),
          resumes: data.viewer?.savedVersions ?? [],
          revision: stored?.revision ?? (resume ? null : 0),
        }}
        previewBackgroundColor={
          previewDocument
            ? (previewDocument.appearance ?? defaultCvAppearance).backgroundColor
            : undefined
        }
        publicUrlEnabled={data.viewer?.publicSnapshot?.publicUrlEnabled ?? false}
        sectionLayout={document?.sectionLayout}
      />
    </WorkspaceProfileContext>
  );
}

function WorkspaceShell({
  identity,
  resumeSelector,
  previewBackgroundColor,
  sectionLayout,
  publicUrlEnabled = false,
  loading = false,
}: {
  readonly identity: WorkspaceIdentity;
  readonly resumeSelector?: ResumeSelectorData;
  readonly previewBackgroundColor?: string;
  readonly sectionLayout?: CvSectionLayout;
  readonly loading?: boolean;
  readonly publicUrlEnabled?: boolean;
}) {
  const { requestedSection, accountSettings } = useRouterState({
    select: ({ location }): { accountSettings: boolean; requestedSection: DashboardSection } => {
      const account =
        location.pathname === routes.dashboard &&
        isAccountSettings(location.search.section, location.search.tab);
      let section: DashboardSection;
      if (location.pathname === routes.insights) section = "insights";
      else if (location.pathname === routes.mcp) section = "mcp";
      else if (location.pathname === routes.me) section = "me";
      else section = getActiveSection(location.search.section) ?? "profile";
      return {
        accountSettings: account,
        requestedSection: section,
      };
    },
  });
  const navigate = useNavigate();
  const router = useRouter();
  const confirmLeave = useLeaveGuard();
  const resetChanges = useResetChanges();
  const activeSection = loading
    ? requestedSection
    : resolveDashboardSection(requestedSection, sectionLayout);

  let editorPanel: ReactNode = <Outlet />;
  if (loading) {
    if (activeSection === "me") editorPanel = <MyCvPending />;
    else if (activeSection === "insights" || activeSection === "mcp") editorPanel = null;
    else editorPanel = <DashboardPanelSkeleton activeSection={activeSection} />;
  } else if (resumeSelector?.revision === null && !accountSettings) {
    editorPanel = (
      <EmptyState
        title={m.workspace_resume_missing()}
        action={
          <Button.Link render={<Link to={routes.dashboard} search={{ resume: undefined }} />}>
            {m.workspace_resume_open_default()}
          </Button.Link>
        }
      />
    );
  }

  return (
    <DashboardShell
      {...getDashboardShellLabels()}
      resumeSelector={resumeSelector}
      insightsHref={router.buildLocation({ to: routes.insights }).href}
      mcpHref={router.buildLocation({ to: routes.mcp }).href}
      actions={loading ? undefined : getDashboardShellActions(sectionLayout)}
      activeSection={activeSection}
      avatarUrl={identity.avatarUrl}
      handle={identity.handle}
      editorPanel={editorPanel}
      onAction={(section) => void navigate({ to: routes.dashboard, search: { section } })}
      onInsights={() => void navigate({ to: routes.insights })}
      onMcp={() => void navigate({ to: routes.mcp })}
      onSignOut={() => {
        if (confirmLeave())
          void signOut({
            fetchOptions: {
              onSuccess: () => {
                resetChanges();
                window.location.href = "/";
              },
            },
          });
      }}
      sectionHref={(section) =>
        router.buildLocation({ to: routes.dashboard, search: { section } }).href
      }
      profileHref={publicUrlEnabled ? `/${identity.handle}` : undefined}
      previewBackgroundColor={previewBackgroundColor}
    />
  );
}
