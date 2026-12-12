import { Box, Button, Callout, Flex, Select } from "@working-cv/design-system";
import { ChevronDownIcon } from "@working-cv/icon";
import { useState } from "react";
import { useCopyText } from "~/hooks/use-copy-text";
import { m } from "~/paraglide/messages";

const mcpEndpoint = "https://api.working.cv/mcp";
const codexCommand = `codex mcp add working-cv --url ${mcpEndpoint}
codex mcp login working-cv`;
const claudeCommand = `claude mcp add --transport http working-cv ${mcpEndpoint}`;

function CommandCard({ command, title }: { readonly command: string; readonly title: string }) {
  const { copy, copied, copying, failed } = useCopyText(command);

  return (
    <Box className="rounded-container border border-border bg-background-layer p-dimension-3 sm:p-dimension-4">
      <Flex justify="end">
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
      <pre className="mt-dimension-3 whitespace-pre-wrap rounded-control [overflow-wrap:anywhere] bg-background-neutral p-dimension-3 font-mono text-caption text-foreground-neutral">
        {command.split("\n").map((line) => (
          <code className="block ps-dimension-3 -indent-3 not-first:mt-dimension-3" key={line}>
            {line}
          </code>
        ))}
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
  const [client, setClient] = useState<"codex" | "claude" | "other">("codex");
  const clients = {
    codex: { label: "Codex", command: codexCommand },
    claude: { label: "Claude Code", command: claudeCommand },
    other: { label: m.mcp_other_client(), command: mcpEndpoint },
  };
  const permissions = {
    "working-cv:read": m.mcp_read_permission(),
    "working-cv:edit": m.mcp_edit_permission(),
    "working-cv:publish": m.mcp_publish_permission(),
    "working-cv:media-delete": m.mcp_media_delete_permission(),
    "working-cv:account-delete": m.mcp_account_delete_permission(),
  };
  return (
    <Box className="rounded-container border border-border bg-background-layer-elevated p-dimension-4 sm:p-dimension-8">
      <h2 className="font-semibold text-heading text-foreground-neutral sm:text-title">
        {m.mcp_heading()}
      </h2>
      <ol className="mt-dimension-6 space-y-dimension-6 sm:mt-dimension-8">
        <li className="relative min-w-0 ps-dimension-10 after:absolute after:start-3.5 after:top-dimension-8 after:-bottom-dimension-4 after:w-px after:bg-border sm:ps-dimension-12">
          <span
            aria-hidden="true"
            className="absolute start-0 top-0 flex size-dimension-7 items-center justify-center rounded-pill bg-background-neutral font-medium text-body-small"
          >
            1
          </span>
          <h3 className="font-medium text-label leading-7" id="mcp-client-heading">
            {m.mcp_select_client()}
          </h3>
          <Select.Root
            onValueChange={(value) => {
              if (value === "codex" || value === "claude" || value === "other") setClient(value);
            }}
            value={client}
          >
            <Select.Trigger
              aria-labelledby="mcp-client-heading"
              className="mt-dimension-3 w-full max-w-md"
            >
              <Select.Value>{clients[client].label}</Select.Value>
              <Select.Icon>
                <ChevronDownIcon size={16} />
              </Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner>
                <Select.Popup>
                  <Select.List>
                    {Object.entries(clients).map(([value, { label }]) => (
                      <Select.Item key={value} value={value}>
                        {label}
                      </Select.Item>
                    ))}
                  </Select.List>
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </li>
        <li className="relative min-w-0 ps-dimension-10 sm:ps-dimension-12">
          <span
            aria-hidden="true"
            className="absolute start-0 top-0 flex size-dimension-7 items-center justify-center rounded-pill bg-background-neutral font-medium text-body-small"
          >
            2
          </span>
          <h3 className="mb-dimension-3 font-medium text-label leading-7">
            {client === "other" ? m.mcp_endpoint_label() : m.mcp_run_command()}
          </h3>
          <CommandCard
            command={clients[client].command}
            key={client}
            title={client === "other" ? m.mcp_endpoint_label() : clients[client].label}
          />
        </li>
      </ol>
      <p className="mt-dimension-6 text-body-small text-foreground-muted">
        {m.mcp_approval_note()}
      </p>
      <details className="group mt-dimension-4 border-border border-t pt-dimension-3">
        <summary className="flex min-h-control-height-medium cursor-pointer list-none items-center gap-dimension-2 rounded-control-small font-medium text-body-small focus-visible:outline-2 focus-visible:outline-focus-ring-color [&::-webkit-details-marker]:hidden select-none">
          <ChevronDownIcon
            aria-hidden="true"
            className="shrink-0 -rotate-90 group-open:rotate-0"
            size={16}
          />
          {m.mcp_permissions_heading()}
        </summary>
        <dl className="divide-y divide-border">
          {Object.entries(permissions).map(([scope, description]) => (
            <div className="py-dimension-3" key={scope}>
              <dt className="text-body-small">
                <code>{scope}</code>
              </dt>
              <dd className="mt-dimension-1 text-body-small text-foreground-muted">
                {description}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-dimension-2 text-caption text-foreground-muted">{m.mcp_security_note()}</p>
      </details>
    </Box>
  );
}
