import { Box, Button, Callout, Flex } from "@working-cv/design-system";
import { useCopyText } from "~/hooks/use-copy-text";
import { m } from "~/paraglide/messages";

const codexCommand = `codex mcp add working-cv --url https://api.working.cv/mcp
codex mcp login working-cv`;
const claudeCommand = "claude mcp add --transport http working-cv https://api.working.cv/mcp";
const mcpEndpoint = "https://api.working.cv/mcp";

function CommandCard({ command, title }: { readonly command: string; readonly title: string }) {
  const { copy, copied, copying, failed } = useCopyText(command);

  return (
    <Box className="rounded-container bg-background-layer p-dimension-4">
      <Flex align="center" className="gap-dimension-3" wrap="wrap" justify="between">
        <p className="font-medium text-label text-foreground-neutral">{title}</p>
        <Button
          aria-label={`${m.mcp_copy()} ${title}`}
          loading={copying}
          onClick={() => void copy()}
          size="small"
          type="button"
          variant="secondary"
        >
          <span className="grid">
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {copied ? m.mcp_copy() : m.mcp_copied()}
            </span>
            <span aria-live="polite" className="col-start-1 row-start-1">
              {copied ? m.mcp_copied() : m.mcp_copy()}
            </span>
          </span>
        </Button>
      </Flex>
      <pre className="mt-dimension-3 overflow-x-auto rounded-control bg-background-neutral p-dimension-3 font-mono text-caption text-foreground-neutral">
        <code>{command}</code>
      </pre>
      {failed ? (
        <Callout className="mt-dimension-3" tone="critical">
          {m.clipboard_copy_failed()}
        </Callout>
      ) : null}
    </Box>
  );
}

export function McpPanel() {
  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <Box className="border-border border-b px-dimension-5 py-dimension-4">
        <h2 className="font-semibold text-heading text-foreground-neutral">{m.mcp_heading()}</h2>
        <p className="mt-dimension-1 max-w-2xl text-body-small text-foreground-muted">
          {m.mcp_description()}
        </p>
      </Box>

      <Flex className="flex-col gap-dimension-6 p-dimension-5">
        <section aria-labelledby="mcp-endpoint-heading">
          <h3 className="font-medium text-label text-foreground-neutral" id="mcp-endpoint-heading">
            {m.mcp_endpoint_heading()}
          </h3>
          <Box className="mt-dimension-4">
            <CommandCard command={mcpEndpoint} title={m.mcp_endpoint_label()} />
          </Box>
        </section>

        <section aria-labelledby="mcp-connect-heading">
          <h3 className="font-medium text-label text-foreground-neutral" id="mcp-connect-heading">
            {m.mcp_connect_heading()}
          </h3>
          <Flex className="mt-dimension-4 flex-col gap-dimension-3">
            <CommandCard command={codexCommand} title="Codex" />
            <CommandCard command={claudeCommand} title="Claude Code" />
          </Flex>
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
                working-cv:edit
              </dt>
              <dd className="mt-dimension-1 text-body-small text-foreground-muted">
                {m.mcp_edit_permission()}
              </dd>
            </Box>
            <Box className="rounded-container border border-border p-dimension-4">
              <dt className="font-medium text-body-small text-foreground-neutral">
                working-cv:publish
              </dt>
              <dd className="mt-dimension-1 text-body-small text-foreground-muted">
                {m.mcp_publish_permission()}
              </dd>
            </Box>
            <Box className="rounded-container border border-border p-dimension-4">
              <dt className="font-medium text-body-small text-foreground-neutral">
                working-cv:media-delete
              </dt>
              <dd className="mt-dimension-1 text-body-small text-foreground-muted">
                {m.mcp_media_delete_permission()}
              </dd>
            </Box>
            <Box className="rounded-container border border-border p-dimension-4">
              <dt className="font-medium text-body-small text-foreground-neutral">
                working-cv:account-delete
              </dt>
              <dd className="mt-dimension-1 text-body-small text-foreground-muted">
                {m.mcp_account_delete_permission()}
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
