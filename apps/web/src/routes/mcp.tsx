import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Box, Button, Flex } from "@working-cv/design-system";
import { useCallback, useState } from "react";
import { routes } from "~/constants/routes";
import { signOut } from "~/lib/auth-client";
import { createPageHead } from "~/lib/page-metadata";
import { getServerSession } from "~/lib/session.functions";
import { m } from "~/paraglide/messages";
import { DashboardShell } from "./dashboard/-components/dashboard-shell";
import {
  getDashboardShellActions,
  getDashboardShellLabels,
} from "./dashboard/-components/dashboard-shell-config";

const codexCommand = `codex mcp add working-cv --url https://api.working.cv/mcp
codex mcp login working-cv`;
const claudeCommand = "claude mcp add --transport http working-cv https://api.working.cv/mcp";
const mcpEndpoint = "https://api.working.cv/mcp";

export const Route = createFileRoute("/mcp")({
  ssr: "data-only",
  loader: async () => {
    const session = await getServerSession();
    if (!session) throw redirect({ to: routes.login });
    if (!session.user.username) throw redirect({ to: routes.onboarding });
    return {
      avatarUrl: session.user.image ?? undefined,
      handle: session.user.username,
    };
  },
  component: McpRoute,
  head: () =>
    createPageHead(m.page_title_mcp(), {
      description: m.mcp_description(),
      noindex: true,
      pathname: routes.mcp,
    }),
});

function McpRoute() {
  const { avatarUrl, handle } = Route.useLoaderData();
  const navigate = useNavigate();
  const handleSignOut = useCallback(async () => {
    await signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.href = "/";
        },
      },
    });
  }, []);

  return (
    <DashboardShell
      {...getDashboardShellLabels()}
      actions={getDashboardShellActions()}
      activeSection="mcp"
      avatarUrl={avatarUrl}
      editorPanel={<McpPanel />}
      handle={handle}
      mobileEditorTitle={m.mcp_heading()}
      onAction={(section) => void navigate({ search: { section }, to: routes.dashboard })}
      onMcp={() => void navigate({ to: routes.mcp })}
      onSignOut={handleSignOut}
      sectionHref={(section) => `${routes.dashboard}?section=${section}`}
      title={m.mcp_heading()}
    />
  );
}

function CommandCard({ command, title }: { readonly command: string; readonly title: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <Box className="rounded-container bg-background-layer p-dimension-4">
      <Flex align="center" className="gap-dimension-3" justify="between">
        <p className="font-medium text-label text-foreground-neutral">{title}</p>
        <Button
          aria-label={m.mcp_copy_command({ title })}
          onClick={async () => {
            await navigator.clipboard.writeText(command);
            setCopied(true);
          }}
          size="xsmall"
          type="button"
          variant="secondary"
        >
          {copied ? m.mcp_copied() : m.mcp_copy()}
        </Button>
      </Flex>
      <pre className="mt-dimension-3 whitespace-pre-wrap break-words rounded-control-small bg-background-neutral p-dimension-3 font-mono text-caption text-foreground-neutral [overflow-wrap:anywhere]">
        <code>{command}</code>
      </pre>
    </Box>
  );
}

export function McpPanel() {
  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <Box className="border-border border-b px-dimension-5 py-dimension-4">
        <h2 className="font-medium text-label text-foreground-neutral">{m.mcp_heading()}</h2>
        <p className="mt-dimension-1 max-w-2xl text-body-small text-foreground-muted">
          {m.mcp_description()}
        </p>
      </Box>

      <Flex className="flex-col gap-dimension-5 p-dimension-5">
        <section aria-labelledby="mcp-connect-heading">
          <h3 className="font-medium text-label text-foreground-neutral" id="mcp-connect-heading">
            {m.mcp_connect_heading()}
          </h3>
          <p className="mt-dimension-1 max-w-2xl text-body-small text-foreground-muted">
            {m.mcp_connect_description()}
          </p>
          <Flex className="mt-dimension-4 flex-col gap-dimension-3">
            <CommandCard command={mcpEndpoint} title={m.mcp_endpoint_label()} />
            <CommandCard command={codexCommand} title="Codex" />
            <CommandCard command={claudeCommand} title="Claude Code" />
          </Flex>
        </section>

        <div className="flex items-center justify-between gap-dimension-4 rounded-container bg-background-neutral-weak p-dimension-4 max-sm:flex-col max-sm:items-start">
          <Box className="min-w-0">
            <p className="font-medium text-body-small text-foreground-neutral">
              {m.mcp_agent_reference_heading()}
            </p>
            <p className="mt-dimension-1 text-body-small text-foreground-muted">
              {m.mcp_agent_reference_description()}
            </p>
          </Box>
          <Button.Link
            render={
              <a
                aria-label={m.mcp_agent_reference_action()}
                href="/llms.txt"
                rel="noopener noreferrer"
                target="_blank"
              />
            }
            size="small"
            variant="secondary"
          >
            {m.mcp_agent_reference_action()}
          </Button.Link>
        </div>
      </Flex>
    </Box>
  );
}
