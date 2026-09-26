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
  it("names each copy action and exposes the available scopes", () => {
    render(<McpPanel />);

    expect(screen.getByRole("button", { name: "Copy mcp_endpoint_label" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy Codex" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy Claude Code" })).toBeVisible();

    expect(screen.getByText("working-cv:read")).toBeVisible();
    for (const scope of ["edit", "publish", "media-delete", "account-delete"]) {
      expect(screen.getByText(`working-cv:${scope}`)).toBeVisible();
    }
    expect(
      screen.queryByRole("link", { name: "mcp_agent_reference_action" }),
    ).not.toBeInTheDocument();
  });
});
