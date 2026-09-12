// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SideNavigation } from ".";

const mediaListeners = new Set<(event: MediaQueryListEvent) => void>();
let mediaMatches = true;

beforeEach(() => {
  mediaMatches = true;
  mediaListeners.clear();
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        mediaListeners.add(listener);
      },
      dispatchEvent: vi.fn(),
      matches: mediaMatches,
      media: query,
      onchange: null,
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        mediaListeners.delete(listener);
      },
    })),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect = vi.fn();
      observe = vi.fn();
      unobserve = vi.fn();
    },
  );
});

afterEach(() => vi.unstubAllGlobals());

function NavigationFixture({
  collapsed,
  onCollapsedChange,
  tone = "neutral",
}: {
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  tone?: "neutral" | "transparent";
}) {
  return (
    <SideNavigation.Provider collapsed={collapsed} onCollapsedChange={onCollapsedChange}>
      <SideNavigation.Root aria-label="Navigation" tone={tone}>
        <SideNavigation.Header>
          <SideNavigation.Trigger aria-label="Toggle navigation" />
        </SideNavigation.Header>
        <SideNavigation.Content data-testid="content">
          <SideNavigation.Group>
            <SideNavigation.GroupLabel>Workspace</SideNavigation.GroupLabel>
            <SideNavigation.Item current>
              <SideNavigation.ItemPrefixIcon svg={<span data-testid="prefix" />} />
              <SideNavigation.ItemLabel>Profile</SideNavigation.ItemLabel>
            </SideNavigation.Item>
          </SideNavigation.Group>
        </SideNavigation.Content>
        <SideNavigation.Footer>Footer</SideNavigation.Footer>
      </SideNavigation.Root>
      <SideNavigation.Inset>Content</SideNavigation.Inset>
    </SideNavigation.Provider>
  );
}

describe("SideNavigation", () => {
  it("exposes the expanded navigation and current page semantics", () => {
    render(<NavigationFixture collapsed={false} />);

    expect(screen.getByRole("navigation", { name: "Navigation" })).toHaveAttribute(
      "data-side-navigation-state",
      "expanded",
    );
    expect(screen.getByRole("button", { name: "Toggle navigation" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Profile" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Content")).toBeVisible();
  });

  it("hides labels while preserving collapsed navigation actions", () => {
    render(<NavigationFixture collapsed tone="transparent" />);

    const navigation = screen.getByRole("navigation", { name: "Navigation" });
    expect(navigation).toHaveAttribute("data-side-navigation-state", "collapsed");
    expect(screen.getByRole("button", { name: "Profile" })).toBeVisible();
  });

  it("requests but does not mutate a controlled collapsed state", async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();

    render(<NavigationFixture collapsed onCollapsedChange={onCollapsedChange} />);
    await user.click(screen.getByRole("button", { name: "Toggle navigation" }));

    expect(onCollapsedChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("navigation", { name: "Navigation" })).toHaveAttribute(
      "data-side-navigation-state",
      "collapsed",
    );
  });

  it("responds to the large navigation breakpoint", () => {
    const onCollapsedChange = vi.fn();
    render(<NavigationFixture onCollapsedChange={onCollapsedChange} />);

    for (const listener of mediaListeners) {
      listener({ matches: false } as MediaQueryListEvent);
    }

    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(window.matchMedia).toHaveBeenCalledWith("(min-width: 1024px)");
  });

  it("does not override a controlled state at the mobile breakpoint", () => {
    mediaMatches = false;
    const onCollapsedChange = vi.fn();

    render(<NavigationFixture collapsed={false} onCollapsedChange={onCollapsedChange} />);

    expect(onCollapsedChange).not.toHaveBeenCalled();
    expect(screen.getByRole("navigation", { name: "Navigation" })).toHaveAttribute(
      "data-side-navigation-state",
      "expanded",
    );
  });

  it("synchronizes its initial state with a mobile navigation breakpoint", () => {
    mediaMatches = false;
    render(<NavigationFixture />);

    expect(screen.getByRole("navigation", { name: "Navigation" })).toHaveAttribute(
      "data-side-navigation-state",
      "collapsed",
    );
  });

  it("marks content after it scrolls away from the top", () => {
    render(<NavigationFixture />);

    const content = screen.getByTestId("content");
    Object.defineProperty(content, "scrollTop", { configurable: true, value: 12 });
    fireEvent.scroll(content);

    expect(content).toHaveAttribute("data-scrolled", "");
  });

  it("exposes native current and disabled item semantics", () => {
    render(
      <SideNavigation.Provider>
        <SideNavigation.Root>
          <SideNavigation.Item current disabled>
            <SideNavigation.ItemLabel>Disabled page</SideNavigation.ItemLabel>
          </SideNavigation.Item>
        </SideNavigation.Root>
      </SideNavigation.Provider>,
    );

    expect(screen.getByRole("button", { name: "Disabled page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Disabled page" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("hides a collapsible panel while collapsed and restores its open state", () => {
    const { rerender } = render(
      <SideNavigation.Provider collapsed={false}>
        <SideNavigation.Root>
          <SideNavigation.ItemCollapsibleRoot defaultOpen>
            <SideNavigation.ItemCollapsibleTrigger>
              <SideNavigation.ItemLabel>Documents</SideNavigation.ItemLabel>
            </SideNavigation.ItemCollapsibleTrigger>
            <SideNavigation.ItemCollapsibleContent>
              <SideNavigation.Item>
                <SideNavigation.ItemLabel>Drafts</SideNavigation.ItemLabel>
              </SideNavigation.Item>
            </SideNavigation.ItemCollapsibleContent>
          </SideNavigation.ItemCollapsibleRoot>
        </SideNavigation.Root>
      </SideNavigation.Provider>,
    );

    expect(screen.getByRole("button", { name: "Documents" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByText("Drafts").closest("[data-collapsible]")).toHaveAttribute(
      "data-open",
      "",
    );

    rerender(
      <SideNavigation.Provider collapsed>
        <SideNavigation.Root>
          <SideNavigation.ItemCollapsibleRoot defaultOpen>
            <SideNavigation.ItemCollapsibleTrigger>
              <SideNavigation.ItemLabel>Documents</SideNavigation.ItemLabel>
            </SideNavigation.ItemCollapsibleTrigger>
            <SideNavigation.ItemCollapsibleContent>
              <SideNavigation.Item>
                <SideNavigation.ItemLabel>Drafts</SideNavigation.ItemLabel>
              </SideNavigation.Item>
            </SideNavigation.ItemCollapsibleContent>
          </SideNavigation.ItemCollapsibleRoot>
        </SideNavigation.Root>
      </SideNavigation.Provider>,
    );

    expect(screen.getByRole("button", { name: "Documents" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByText("Drafts").closest("[data-collapsible]")).not.toHaveAttribute(
      "data-open",
    );

    rerender(
      <SideNavigation.Provider collapsed={false}>
        <SideNavigation.Root>
          <SideNavigation.ItemCollapsibleRoot defaultOpen>
            <SideNavigation.ItemCollapsibleTrigger>
              <SideNavigation.ItemLabel>Documents</SideNavigation.ItemLabel>
            </SideNavigation.ItemCollapsibleTrigger>
            <SideNavigation.ItemCollapsibleContent>
              <SideNavigation.Item>
                <SideNavigation.ItemLabel>Drafts</SideNavigation.ItemLabel>
              </SideNavigation.Item>
            </SideNavigation.ItemCollapsibleContent>
          </SideNavigation.ItemCollapsibleRoot>
        </SideNavigation.Root>
      </SideNavigation.Provider>,
    );

    expect(screen.getByRole("button", { name: "Documents" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("removes closed collapsible content from interaction and accessibility", () => {
    render(
      <SideNavigation.Provider>
        <SideNavigation.Root>
          <SideNavigation.ItemCollapsibleRoot>
            <SideNavigation.ItemCollapsibleTrigger>
              <SideNavigation.ItemLabel>Documents</SideNavigation.ItemLabel>
            </SideNavigation.ItemCollapsibleTrigger>
            <SideNavigation.ItemCollapsibleContent data-open="false">
              <SideNavigation.Item>
                <SideNavigation.ItemLabel>Drafts</SideNavigation.ItemLabel>
              </SideNavigation.Item>
            </SideNavigation.ItemCollapsibleContent>
          </SideNavigation.ItemCollapsibleRoot>
        </SideNavigation.Root>
      </SideNavigation.Provider>,
    );

    const content = screen.getByText("Drafts").closest("[data-collapsible]");
    expect(content).toHaveAttribute("aria-hidden", "true");
    expect(content).toHaveAttribute("inert");
    expect(content).not.toHaveAttribute("data-open");
  });
});
