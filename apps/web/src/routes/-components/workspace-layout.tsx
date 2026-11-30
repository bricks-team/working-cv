import { getRouteApi, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { routes } from "~/constants/routes";
import { signOut } from "~/lib/auth-client";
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
import type { DashboardSection } from "../dashboard/-components/dashboard-sections";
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
    publicUrlEnabled: false,
  }));
  const updateIdentity = useCallback((patch: Partial<WorkspaceIdentity>) => {
    setIdentity((current) => ({ ...current, ...patch }));
  }, []);
  return (
    <WorkspaceIdentityContext value={updateIdentity}>
      <WorkspaceProfileContext value={identity}>
        <EditorChangesProvider>
          <WorkspaceShell identity={identity} />
        </EditorChangesProvider>
      </WorkspaceProfileContext>
    </WorkspaceIdentityContext>
  );
}

function WorkspaceShell({ identity }: { readonly identity: WorkspaceIdentity }) {
  const location = useRouterState({ select: (state) => state.location });
  const navigate = useNavigate();
  const confirmLeave = useLeaveGuard();
  const resetChanges = useResetChanges();
  const activeSection: DashboardSection =
    location.pathname === routes.insights
      ? "insights"
      : location.pathname === routes.mcp
        ? "mcp"
        : (location.search.section ?? "profile");

  return (
    <DashboardShell
      {...getDashboardShellLabels()}
      actions={getDashboardShellActions(identity.sectionLayout)}
      activeSection={activeSection}
      avatarUrl={identity.avatarUrl}
      handle={identity.handle}
      editorPanel={<Outlet />}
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
      profileHref={identity.publicUrlEnabled ? `/${identity.handle}` : undefined}
    />
  );
}
