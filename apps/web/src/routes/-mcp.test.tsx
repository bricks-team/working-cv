import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { McpPanel } from "./mcp";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => (values?: { title?: string }) =>
        key === "mcp_copy_command" ? `Copy ${values?.title}` : String(key),
    },
  ),
}));

describe("McpPanel", () => {
  it("names each copy action and keeps commands readable without horizontal scrolling", () => {
    const { container } = render(<McpPanel />);

    expect(screen.getByRole("button", { name: "Copy mcp_endpoint_label" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy Codex" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy Claude Code" })).toBeVisible();

    for (const command of container.querySelectorAll("pre")) {
      expect(command).toHaveClass("whitespace-pre-wrap", "break-words", "[overflow-wrap:anywhere]");
      expect(command).not.toHaveClass("overflow-x-auto");
    }

    expect(container.querySelectorAll("section")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "mcp_agent_reference_action" })).toHaveAttribute(
      "href",
      "/llms.txt",
    );
    expect(screen.queryByText("mcp_auth_heading")).not.toBeInTheDocument();
    expect(screen.queryByText("mcp_permissions_heading")).not.toBeInTheDocument();
  });
});
