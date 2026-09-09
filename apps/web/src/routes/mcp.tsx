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

      <Flex className="flex-col gap-dimension-6 p-dimension-5">
        <section aria-labelledby="mcp-endpoint-heading">
          <h3 className="font-medium text-label text-foreground-neutral" id="mcp-endpoint-heading">
            {m.mcp_endpoint_heading()}
          </h3>
          <p className="mt-dimension-1 text-body-small text-foreground-muted">
            {m.mcp_endpoint_description()}
          </p>
          <Box className="mt-dimension-4">
            <CommandCard command={mcpEndpoint} title={m.mcp_endpoint_label()} />
          </Box>
          <h4 className="mt-dimension-4 font-medium text-body-small text-foreground-neutral">
            {m.mcp_compatible_clients()}
          </h4>
          <ul className="mt-dimension-2 flex flex-wrap gap-dimension-2">
            {["Codex", "Claude Code", "GitHub Copilot", "Paseo", m.mcp_other_clients()].map(
              (client) => (
                <li
                  className="rounded-pill bg-background-neutral-weak px-dimension-3 py-dimension-1-5 text-caption text-foreground-neutral"
                  key={client}
                >
                  {client}
                </li>
              ),
            )}
          </ul>
        </section>

        <section aria-labelledby="mcp-connect-heading">
          <h3 className="font-medium text-label text-foreground-neutral" id="mcp-connect-heading">
            {m.mcp_connect_heading()}
          </h3>
          <p className="mt-dimension-1 text-body-small text-foreground-muted">
            {m.mcp_connect_description()}
          </p>
          <Flex className="mt-dimension-4 flex-col gap-dimension-3">
            <CommandCard command={codexCommand} title="Codex" />
            <CommandCard command={claudeCommand} title="Claude Code" />
          </Flex>
        </section>

        <section aria-labelledby="mcp-auth-heading">
          <h3 className="font-medium text-label text-foreground-neutral" id="mcp-auth-heading">
            {m.mcp_auth_heading()}
          </h3>
          <ol className="mt-dimension-3 grid gap-dimension-3 sm:grid-cols-3">
            {[m.mcp_auth_step_login(), m.mcp_auth_step_consent(), m.mcp_auth_step_return()].map(
              (step, index) => (
                <li
                  className="flex h-full flex-col rounded-container border border-border bg-background-neutral-weak p-dimension-4"
                  key={step}
                >
                  <span className="flex size-dimension-7 shrink-0 items-center justify-center rounded-control-small bg-background-brand font-semibold text-label text-foreground-on-brand">
                    {index + 1}
                  </span>
                  <p className="mt-dimension-3 text-body-small text-foreground-neutral">{step}</p>
                </li>
              ),
            )}
          </ol>
        </section>

        <section aria-labelledby="mcp-permissions-heading">
          <h3
            className="font-medium text-label text-foreground-neutral"
            id="mcp-permissions-heading"
          >
            {m.mcp_permissions_heading()}
          </h3>
          <dl className="mt-dimension-3 grid gap-dimension-3 sm:grid-cols-2">
            <Box className="rounded-container border border-border p-dimension-4">
              <dt className="font-medium text-body-small text-foreground-neutral">
                working-cv:read
              </dt>
              <dd className="mt-dimension-1 text-body-small text-foreground-muted">
                {m.mcp_read_permission()}
              </dd>
            </Box>
            <Box className="rounded-container border border-border p-dimension-4">
              <dt className="font-medium text-body-small text-foreground-neutral">
                working-cv:write
              </dt>
              <dd className="mt-dimension-1 text-body-small text-foreground-muted">
                {m.mcp_write_permission()}
              </dd>
            </Box>
          </dl>
          <p className="mt-dimension-3 text-caption text-foreground-muted">
            {m.mcp_security_note()}
          </p>
        </section>
      </Flex>
    </Box>
  );
}
