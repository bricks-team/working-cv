import { Box, Button, Callout, HStack, Select, VStack } from "@working-cv/design-system";
import { ChevronDownIcon } from "@working-cv/icon";
import { useState } from "react";
import { useCopyText } from "~/hooks/use-copy-text";
import { m } from "~/paraglide/messages";

const mcpEndpoint = "https://api.working.cv/mcp";
const codexCommand = `codex mcp add working-cv --url ${mcpEndpoint}
codex mcp login working-cv`;
const claudeCommand = `claude mcp add --transport http working-cv ${mcpEndpoint}`;

function CommandStep({
  command,
  copyTarget,
  heading,
}: {
  readonly command: string;
  readonly copyTarget: string;
  readonly heading: string;
}) {
  const { copy, copied, copying, failed } = useCopyText(command);

  return (
    <VStack as="li" className="sm:ps-dimension-10" gap="x3">
      <HStack align="center" className="sm:-ms-dimension-10" gap="x3">
        <span
          aria-hidden="true"
          className="flex size-dimension-7 shrink-0 items-center justify-center rounded-pill bg-background-neutral font-medium text-body-small"
        >
          2
        </span>
        <h3 className="min-w-0 flex-1 text-balance wrap-anywhere font-medium text-label">
          {heading}
        </h3>
        <Button
          aria-label={`${m.mcp_copy()} ${copyTarget}`}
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
      </HStack>
      <pre className="whitespace-pre-wrap rounded-control wrap-anywhere bg-background-neutral p-dimension-3 font-mono text-caption text-foreground-neutral">
        {command.split("\n").map((line) => (
          <code
            className="block ps-dimension-3 -indent-dimension-3 not-first:mt-dimension-3"
            key={line}
          >
            {line}
          </code>
        ))}
      </pre>
      {failed ? <Callout tone="critical">{m.clipboard_copy_failed()}</Callout> : null}
    </VStack>
  );
}

export function McpPanel() {
  const [client, setClient] = useState<"codex" | "claude" | "other">("codex");
  const clients = {
    codex: { label: "Codex", command: codexCommand },
    claude: { label: "Claude Code", command: claudeCommand },
    other: { label: m.mcp_other_client(), command: mcpEndpoint },
  };
  const commandHeading = client === "other" ? m.mcp_endpoint_label() : m.mcp_run_command();
  const permissions = {
    "working-cv:read": m.mcp_read_permission(),
    "working-cv:edit": m.mcp_edit_permission(),
    "working-cv:publish": m.mcp_publish_permission(),
    "working-cv:media-delete": m.mcp_media_delete_permission(),
    "working-cv:account-delete": m.mcp_account_delete_permission(),
  };
  return (
    <Box className="rounded-container border border-border bg-background-layer-elevated px-dimension-5 py-dimension-4">
      <h2 className="font-semibold text-heading text-foreground-neutral">{m.mcp_heading()}</h2>
      <ol className="mt-dimension-6 space-y-dimension-6">
        <VStack
          as="li"
          className="relative sm:ps-dimension-10 sm:after:absolute sm:after:start-dimension-3-5 sm:after:top-dimension-9 sm:after:-bottom-dimension-5 sm:after:w-px sm:after:bg-border"
          gap="x3"
        >
          <HStack
            align="center"
            className="min-h-control-height-small sm:-ms-dimension-10"
            gap="x3"
          >
            <span
              aria-hidden="true"
              className="flex size-dimension-7 shrink-0 items-center justify-center rounded-pill bg-background-neutral font-medium text-body-small"
            >
              1
            </span>
            <h3 className="font-medium text-label" id="mcp-client-heading">
              {m.mcp_select_client()}
            </h3>
          </HStack>
          <Select.Root
            onValueChange={(value) => {
              if (value === "codex" || value === "claude" || value === "other") setClient(value);
            }}
            value={client}
          >
            <Select.Trigger aria-labelledby="mcp-client-heading" className="w-full max-w-md">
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
        </VStack>
        <CommandStep
          command={clients[client].command}
          copyTarget={client === "other" ? commandHeading : clients[client].label}
          heading={commandHeading}
          key={client}
        />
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
              <dt className="wrap-anywhere text-body-small">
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
