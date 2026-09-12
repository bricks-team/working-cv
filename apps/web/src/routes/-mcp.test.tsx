import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { McpPanel } from "./mcp";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () => (key === "mcp_copy" ? "Copy" : String(key)),
    },
  ),
}));

describe("McpPanel", () => {
  it("names each copy action and keeps long commands scrollable", () => {
    const { container } = render(<McpPanel />);

    expect(screen.getByRole("button", { name: "Copy mcp_endpoint_label" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy Codex" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy Claude Code" })).toBeVisible();

    for (const command of container.querySelectorAll("pre")) {
      expect(command).toHaveClass("overflow-x-auto");
      expect(command).not.toHaveClass("whitespace-pre-wrap");
    }

    expect(container.querySelectorAll("section")).toHaveLength(3);
    expect(screen.getByText("working-cv:read")).toBeVisible();
    expect(screen.getByText("working-cv:write")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "mcp_agent_reference_action" }),
    ).not.toBeInTheDocument();
  });
});
