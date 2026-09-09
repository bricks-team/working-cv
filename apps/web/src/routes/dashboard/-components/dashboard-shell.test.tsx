import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DashboardShell } from "./dashboard-shell";

const actions = [
  { description: "Edit profile", label: "Profile", section: "profile" as const },
  { description: "Edit experience", label: "Experience", section: "positions" as const },
  { description: "Edit projects", label: "Projects", section: "projects" as const },
];

function renderShell() {
  const onAction = vi.fn();
  const onMcp = vi.fn();
  const onSignOut = vi.fn();

  const rendered = render(
    <main id="main-content">
      <DashboardShell
        actions={actions}
        activeSection="profile"
        analyticsLabel="Analytics"
        aiLabel="AI Integration"
        avatarUrl="https://example.com/avatar.png"
        closeNavigationLabel="Close navigation"
        insightsHref="/insights"
        insightsLabel="Insights"
        mcpHref="/mcp"
        mcpLabel="MCP connection"
        mobileEditorTitle="Profile"
        collapseNavigationLabel="Collapse navigation"
        editorLabel="Editor"
        editorPanel={<p>Editor panel</p>}
        expandNavigationLabel="Expand navigation"
        handle="haklee"
        homeLabel="working.cv home"
        onAction={onAction}
        onMcp={onMcp}
        onSignOut={onSignOut}
        openNavigationLabel="Open navigation"
        profileHref="/haklee"
        profileLabel="View profile"
        profileSettingsLabel="Profile settings"
        sectionsLabel="CV sections"
        signOutLabel="Sign out"
        title="CV editor"
      />
    </main>,
  );

  return { ...rendered, onAction, onMcp, onSignOut };
}

describe("DashboardShell", () => {
  it("uses the side navigation for desktop section selection", async () => {
    const user = userEvent.setup();
    const { container, onAction } = renderShell();

    const navigation = screen.getByRole("navigation", { name: "CV sections" });
    expect(navigation).toBeVisible();
    expect(navigation.querySelector('svg[viewBox="0 0 86 9"]')).toHaveClass("relative", "top-px");
    expect(screen.getByRole("button", { name: "Collapse navigation" })).toHaveClass(
      "top-dimension-1-5",
    );
    expect(screen.getByRole("heading", { level: 1, name: "CV editor" })).toBeInTheDocument();
    const mobileTitle = within(
      container.querySelector("[data-dashboard-content]") as HTMLElement,
    ).getByText("Profile");
    expect(mobileTitle).toHaveClass("md:hidden");
    expect(mobileTitle).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("link", { name: "working.cv home" })).toHaveLength(2);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    const content = container.querySelector("[data-dashboard-content]");
    expect(content).toBeInTheDocument();
    expect(within(content as HTMLElement).getByText("Editor panel")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Profile" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Profile" }).querySelector("svg")).toHaveAttribute(
      "fill",
      "currentColor",
    );
    const accountTrigger = screen.getByRole("button", { name: "haklee" });
    expect(accountTrigger).toBeVisible();
    expect(accountTrigger).toHaveClass("min-h-11");
    expect(accountTrigger).toHaveClass("focus-visible:ring-focus-ring-color");
    expect(screen.getByRole("img", { name: "haklee" }).parentElement).toHaveStyle({
      height: "var(--dimension-8)",
      width: "var(--dimension-8)",
    });
    expect(screen.getByText("@haklee")).toHaveClass("font-medium");
    expect(screen.getByText("Profile settings")).toHaveClass("text-caption");
    const accountChevron = accountTrigger.querySelector("[data-account-menu-chevron]");
    expect(accountChevron?.querySelector("path")).toHaveAttribute("d", "M6 9l6 6l6 -6");
    expect(accountChevron).not.toHaveClass("rotate-180");
    await user.click(accountTrigger);
    await screen.findByRole("menuitem", { name: "Profile settings" });
    expect(
      screen.getByRole("button", { name: "haklee" }).querySelector("[data-account-menu-chevron]"),
    ).toHaveClass("rotate-180");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("banner")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Experience" }));

    expect(onAction).toHaveBeenCalledWith("positions");
    expect(screen.getByRole("link", { name: "View profile" })).toHaveAttribute("href", "/haklee");
    expect(screen.getByRole("link", { name: "View profile" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "View profile" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  it("opens profile settings from the account menu at the bottom", async () => {
    const user = userEvent.setup();
    const { onAction } = renderShell();

    const navigation = screen.getByRole("navigation", { name: "CV sections" });
    const account = within(navigation).getByRole("button", { name: "haklee" });

    expect(account).toBeVisible();
    expect(account.parentElement?.parentElement).toHaveClass("shrink-0");
    await user.click(account);
    await user.click(await screen.findByRole("menuitem", { name: "Profile settings" }));

    expect(onAction).toHaveBeenCalledWith("settings");
  });

  it("links to MCP from the AI Integration group", async () => {
    const user = userEvent.setup();
    const { onMcp } = renderShell();

    const navigation = screen.getByRole("navigation", { name: "CV sections" });
    expect(within(navigation).getByText("AI Integration")).toBeVisible();
    const mcp = within(navigation).getByRole("link", { name: "MCP connection" });

    expect(mcp).toHaveAttribute("href", "/mcp");
    await user.click(mcp);

    expect(onMcp).toHaveBeenCalledOnce();
  });

  it("keeps the account avatar reachable in the collapsed rail", async () => {
    const user = userEvent.setup();
    renderShell();

    expect(screen.getByRole("button", { name: "haklee" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Collapse navigation" }));

    expect(screen.getByRole("navigation", { name: "CV sections" })).toHaveAttribute(
      "data-side-navigation-state",
      "collapsed",
    );
    const account = screen.getByLabelText("haklee", { selector: "button" });
    expect(account).toBeVisible();
    expect(account).toHaveClass(
      "group-data-[side-navigation-state=collapsed]/side-navigation:justify-center",
    );
    expect(account).toHaveClass(
      "group-data-[side-navigation-state=collapsed]/side-navigation:size-11",
    );
    await user.click(account);
    expect(await screen.findByRole("menuitem", { name: "Profile settings" })).toBeVisible();
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Expand navigation" })).toBeVisible();
  });

  it("selects a mobile section and closes the sheet", async () => {
    const user = userEvent.setup();
    const { onAction } = renderShell();

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog", { name: "CV sections" });
    const mobileNavigation = within(dialog).getByRole("navigation", { name: "CV sections" });
    expect(dialog).not.toHaveClass(
      "rounded-overlay",
      "bg-background-layer-elevated",
      "shadow-elevation-modal",
      "p-dimension-6",
    );
    expect(dialog).toHaveClass("w-side-navigation-width-expanded", "max-w-full");
    expect(mobileNavigation).toHaveClass("bg-background-side-navigation");
    await user.click(within(mobileNavigation).getByRole("button", { name: "Projects" }));

    expect(onAction).toHaveBeenCalledWith("projects");
    expect(screen.queryByRole("dialog", { name: "CV sections" })).not.toBeInTheDocument();
  });

  it("keeps mobile navigation content padded inside the drawer", async () => {
    const user = userEvent.setup();
    renderShell();

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog", { name: "CV sections" });
    const mobileNavigation = within(dialog).getByRole("navigation", { name: "CV sections" });
    const [header, content, footer] = Array.from(mobileNavigation.children);

    expect(dialog).toHaveClass("w-side-navigation-width-expanded", "max-w-full");
    expect(dialog).toHaveClass("!p-0");

    expect(header).toHaveClass("p-2");
    expect(content).toHaveClass("px-2", "pt-2");
    expect(footer).toHaveClass("p-2");
  });

  it("opens profile settings from the mobile account menu", async () => {
    const user = userEvent.setup();
    const { onAction } = renderShell();

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog", { name: "CV sections" });
    await user.click(within(dialog).getByRole("button", { name: "haklee" }));
    await user.click(await screen.findByRole("menuitem", { name: "Profile settings" }));

    expect(onAction).toHaveBeenCalledWith("settings");
    expect(screen.queryByRole("dialog", { name: "CV sections" })).not.toBeInTheDocument();
  });

  it("keeps sign-out in the unified account menu", async () => {
    const user = userEvent.setup();
    const { onSignOut } = renderShell();

    expect(screen.getByRole("img", { name: "haklee" })).toHaveAttribute(
      "src",
      "https://example.com/avatar.png",
    );
    await user.click(screen.getByRole("button", { name: "haklee" }));
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));

    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it("shows the handle initial when the avatar image fails", () => {
    renderShell();

    const image = screen.getByRole("img", { name: "haklee" });
    const avatar = image.parentElement;
    fireEvent.error(image);

    expect(avatar).not.toBeNull();
    expect(within(avatar as HTMLElement).queryByRole("img")).not.toBeInTheDocument();
    expect(within(avatar as HTMLElement).getByText("H")).not.toHaveAttribute("aria-hidden");
  });

  it("closes the mobile sheet when the desktop breakpoint starts matching", async () => {
    const user = userEvent.setup();
    let matches = false;
    const changeListeners = new Set<(event: MediaQueryListEvent) => void>();
    const matchMedia = vi.fn().mockImplementation(() => ({
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        changeListeners.add(listener);
      },
      get matches() {
        return matches;
      },
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal("matchMedia", matchMedia);
    renderShell();

    expect(matchMedia).toHaveBeenCalledWith("(min-width: 48rem)");

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(screen.getByRole("dialog", { name: "CV sections" })).toBeInTheDocument();

    matches = true;
    act(() => {
      for (const listener of changeListeners) {
        listener({ matches: true } as MediaQueryListEvent);
      }
    });

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "CV sections" })).not.toBeInTheDocument(),
    );
    vi.unstubAllGlobals();
  });

  it("hands a plain click on the insights link to the router instead of the browser", () => {
    const onInsights = vi.fn();
    render(
      <main id="main-content">
        <DashboardShell
          actions={actions}
          activeSection="profile"
          analyticsLabel="Analytics"
          aiLabel="AI Integration"
          closeNavigationLabel="Close navigation"
          collapseNavigationLabel="Collapse navigation"
          editorLabel="Editor"
          editorPanel={<p>Editor panel</p>}
          expandNavigationLabel="Expand navigation"
          handle="haklee"
          homeLabel="working.cv home"
          insightsHref="/insights"
          insightsLabel="Insights"
          mcpHref="/mcp"
          mcpLabel="MCP connection"
          onAction={vi.fn()}
          onInsights={onInsights}
          onSignOut={vi.fn()}
          openNavigationLabel="Open navigation"
          profileLabel="View profile"
          profileSettingsLabel="Profile settings"
          sectionsLabel="CV sections"
          signOutLabel="Sign out"
          title="CV editor"
        />
      </main>,
    );

    const insights = screen.getAllByRole("link", { name: "Insights" })[0] as HTMLAnchorElement;
    expect(insights).toHaveAttribute("href", "/insights");

    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    act(() => {
      insights.dispatchEvent(click);
    });

    expect(onInsights).toHaveBeenCalledTimes(1);
    expect(click.defaultPrevented).toBe(true);
  });
});
