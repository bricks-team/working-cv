import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../dashboard-edit-panel", () => ({
  DashboardEditPanel: () => <section data-testid="editor-card" />,
}));

import { DashboardEditorPanel } from "../dashboard-editor-panel";

describe("DashboardEditorPanel", () => {
  it("separates a save error from the editor card with the shared critical surface", () => {
    render(
      <DashboardEditorPanel
        actions={{} as never}
        activeSection="profile"
        fetchError="Couldn't save profile. Please try again."
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        positions={[]}
        profile={null}
        published={false}
        projects={[]}
        username="alex"
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert.parentElement).toHaveStyle({
      flexDirection: "column",
      gap: "var(--dimension-3)",
    });
    expect(alert).toHaveClass(
      "rounded-container",
      "border",
      "border-stroke-critical",
      "bg-background-critical-subtle",
    );
    expect(screen.getByTestId("editor-card")).toBeInTheDocument();
  });
});
