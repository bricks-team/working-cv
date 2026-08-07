import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DashboardShell } from "../dashboard-shell";

const actions = [
  { description: "Edit profile", label: "Profile", section: "profile" as const },
  { description: "Edit experience", label: "Experience", section: "positions" as const },
  { description: "Edit projects", label: "Projects", section: "projects" as const },
];

function renderShell() {
  const onAction = vi.fn();
  const onSignOut = vi.fn();

  const rendered = render(
    <main id="main-content">
      <DashboardShell
        actions={actions}
        activeSection="profile"
        avatarUrl="https://example.com/avatar.png"
        closeNavigationLabel="Close navigation"
        collapseNavigationLabel="Collapse navigation"
        editorLabel="Editor"
        editorPanel={<p>Editor panel</p>}
        expandNavigationLabel="Expand navigation"
        handle="haklee"
        onAction={onAction}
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

  return { ...rendered, onAction, onSignOut };
}

describe("DashboardShell", () => {
  it("uses the side navigation for desktop section selection", async () => {
    const user = userEvent.setup();
    const { container, onAction } = renderShell();

    const navigation = screen.getByRole("navigation", { name: "CV sections" });
    expect(navigation).toBeVisible();
    expect(screen.getByRole("heading", { level: 1, name: "CV editor" })).toBeInTheDocument();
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
    expect(accountTrigger).toHaveClass("h-control-height-medium");
    expect(accountTrigger).toHaveClass("focus-visible:ring-focus-ring-color");
    expect(screen.getByRole("img", { name: "haklee" }).parentElement).toHaveStyle({
      height: "var(--dimension-8)",
      width: "var(--dimension-8)",
    });
    expect(screen.getByText("haklee")).toHaveClass("font-medium");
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

  it("places profile settings at the bottom of the side navigation", async () => {
    const user = userEvent.setup();
    const { onAction } = renderShell();

    const navigation = screen.getByRole("navigation", { name: "CV sections" });
    const settings = within(navigation).getByRole("button", { name: "Profile settings" });

    expect(settings).toBeVisible();
    expect(settings.parentElement?.parentElement).toHaveClass("shrink-0");
    await user.click(settings);

    expect(onAction).toHaveBeenCalledWith("settings");
  });

  it("hides the desktop profile menu from the collapsed rail without a layout jump", async () => {
    const user = userEvent.setup();
    renderShell();

    expect(screen.getByRole("button", { name: "haklee" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Collapse navigation" }));

    expect(screen.getByRole("navigation", { name: "CV sections" })).toHaveAttribute(
      "data-side-navigation-state",
      "collapsed",
    );
    const hiddenProfileMenu = screen.getByLabelText("haklee", { selector: "button" });
    expect(hiddenProfileMenu).toHaveAttribute("aria-hidden", "true");
    expect(hiddenProfileMenu).toHaveAttribute("inert");
    expect(hiddenProfileMenu).toHaveClass("scale-95", "opacity-0");
    expect(hiddenProfileMenu.parentElement).toHaveClass("max-h-0");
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

  it("keeps the mobile account menu above the navigation sheet", async () => {
    const user = userEvent.setup();
    const { onAction } = renderShell();

    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog", { name: "CV sections" });
    await user.click(within(dialog).getByRole("button", { name: "haklee" }));

    const menu = await screen.findByRole("menu", { name: "haklee" });
    expect(menu.parentElement).toHaveClass("z-dropdown");
    await user.click(within(menu).getByRole("menuitem", { name: "Profile settings" }));

    expect(onAction).toHaveBeenCalledWith("settings");
    expect(screen.queryByRole("dialog", { name: "CV sections" })).not.toBeInTheDocument();
  });

  it("keeps profile settings and sign-out in the account menu", async () => {
    const user = userEvent.setup();
    const { onAction, onSignOut } = renderShell();

    expect(screen.getByRole("img", { name: "haklee" })).toHaveAttribute(
      "src",
      "https://example.com/avatar.png",
    );
    await user.click(screen.getByRole("button", { name: "haklee" }));
    await user.click(await screen.findByRole("menuitem", { name: "Profile settings" }));

    expect(onAction).toHaveBeenCalledWith("settings");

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
});
