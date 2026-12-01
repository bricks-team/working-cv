import { parseCvDocument, type CvSectionLayout } from "@working-cv/cv-document";
import { useLazyLoadQuery } from "react-relay";
import DashboardQueryRequest, { type DashboardQuery } from "~/__generated__/DashboardQuery.graphql";
import {
  ClientOnly,
  getRouteApi,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { Suspense, useCallback, useState } from "react";
import { MyCvPending } from "./my-cv-pending";
import { routes } from "~/constants/routes";
import { signOut } from "~/lib/auth-client";
import { defaultCvAppearance } from "~/lib/cv-appearance";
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
  resolveDashboardSection,
  type DashboardSection,
} from "../dashboard/-components/dashboard-sections";
import { DashboardPanelSkeleton } from "../dashboard/-components/dashboard-skeleton";
import {
  WorkspaceIdentityContext,
  WorkspaceProfileContext,
  type WorkspaceIdentity,
} from "../dashboard/-hooks/use-workspace-identity";

const workspaceRoute = getRouteApi("/_workspace");

export function WorkspaceLayout() {
  const { session } = workspaceRoute.useLoaderData();
  const [identity, setIdentity] = useState<WorkspaceIdentity>(() => ({
    avatarUrl: session.user.image ?? undefined,
    handle: session.user.username ?? "",
  }));
  const updateIdentity = useCallback((patch: Partial<WorkspaceIdentity>) => {
    setIdentity((current) => ({ ...current, ...patch }));
  }, []);
  const fallback = <WorkspaceShell identity={identity} loading />;
  return (
    <WorkspaceIdentityContext value={updateIdentity}>
      <WorkspaceProfileContext value={identity}>
        <EditorChangesProvider>
          <ClientOnly fallback={fallback}>
            <Suspense fallback={fallback}>
              <WorkspaceNavigation identity={identity} />
            </Suspense>
          </ClientOnly>
        </EditorChangesProvider>
      </WorkspaceProfileContext>
    </WorkspaceIdentityContext>
  );
}

function WorkspaceNavigation({ identity }: { readonly identity: WorkspaceIdentity }) {
  const data = useLazyLoadQuery<DashboardQuery>(
    DashboardQueryRequest,
    {},
    { fetchPolicy: "store-and-network" },
  );
  const payload = data.viewer?.document?.payload;
  const document = payload ? parseCvDocument(JSON.parse(payload)) : undefined;
  return (
    <WorkspaceShell
      identity={identity}
      previewBackgroundColor={
        document ? (document.appearance ?? defaultCvAppearance).backgroundColor : undefined
      }
      publicUrlEnabled={data.viewer?.publicSnapshot?.publicUrlEnabled ?? false}
      sectionLayout={document?.sectionLayout}
    />
  );
}

function WorkspaceShell({
  identity,
  previewBackgroundColor,
  sectionLayout,
  publicUrlEnabled = false,
  loading = false,
}: {
  readonly identity: WorkspaceIdentity;
  readonly previewBackgroundColor?: string;
  readonly sectionLayout?: CvSectionLayout;
  readonly loading?: boolean;
  readonly publicUrlEnabled?: boolean;
}) {
  const location = useRouterState({ select: (state) => state.location });
  const navigate = useNavigate();
  const confirmLeave = useLeaveGuard();
  const resetChanges = useResetChanges();
  const requestedSection: DashboardSection =
    location.pathname === routes.insights
      ? "insights"
      : location.pathname === routes.mcp
        ? "mcp"
        : location.pathname === routes.me
          ? "me"
          : (location.search.section ?? "profile");

  const activeSection = loading
    ? requestedSection
    : resolveDashboardSection(requestedSection, sectionLayout);

  return (
    <DashboardShell
      {...getDashboardShellLabels()}
      actions={loading ? [] : getDashboardShellActions(sectionLayout)}
      activeSection={activeSection}
      avatarUrl={identity.avatarUrl}
      handle={identity.handle}
      editorPanel={
        loading ? (
          activeSection === "me" ? (
            <MyCvPending />
          ) : activeSection === "insights" || activeSection === "mcp" ? null : (
            <DashboardPanelSkeleton activeSection={activeSection} />
          )
        ) : (
          <Outlet />
        )
      }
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
      sectionHref={(section) => `${routes.dashboard}?section=${section}`}
      profileHref={publicUrlEnabled ? `/${identity.handle}` : undefined}
      previewBackgroundColor={previewBackgroundColor}
    />
  );
}
