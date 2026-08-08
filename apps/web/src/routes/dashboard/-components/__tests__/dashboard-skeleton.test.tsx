import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardPanelSkeleton, DashboardSkeleton } from "../dashboard-skeleton";

describe("DashboardSkeleton", () => {
  it("exposes loading status and both responsive landmarks", () => {
    render(<DashboardSkeleton loadingLabel="Loading dashboard" sectionsLabel="CV sections" />);

    expect(screen.getByRole("navigation", { name: "CV sections" })).toBeVisible();
    expect(screen.getByRole("banner")).toBeVisible();
    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBeInTheDocument();
  });

  it("matches side navigation item row height", () => {
    const { container } = render(
      <DashboardSkeleton loadingLabel="Loading dashboard" sectionsLabel="CV sections" />,
    );
    const nav = screen.getByRole("navigation", { name: "CV sections" });
    const itemRows = [...nav.querySelectorAll(".h-control-height-medium.rounded-navigation-item")];

    expect(itemRows.length).toBeGreaterThanOrEqual(5);
    expect(container.querySelector(".h-control-height-small.rounded-navigation-item")).toBeNull();
    expect(nav.querySelector('[data-skeleton-radius="full"].size-dimension-8')).toBeTruthy();
    expect(
      nav.querySelector(".absolute.top-dimension-1-5.right-2.size-control-height-medium"),
    ).toBeTruthy();
  });

  it("reflects the active section while the document unlocks", () => {
    const { container } = render(
      <DashboardSkeleton
        activeSection="projects"
        loadingLabel="Loading dashboard"
        sectionsLabel="CV sections"
      />,
    );

    expect(container.querySelector('[data-dashboard-skeleton-section="projects"]')).toBeTruthy();
    expect(container.querySelector(".bg-background-neutral-weak")).toBeNull();
  });
});

describe("DashboardPanelSkeleton layout structure", () => {
  it("mirrors profile field spacing with design-system field roots", () => {
    const { container } = render(<DashboardPanelSkeleton activeSection="profile" linkCount={0} />);

    expect(container.querySelectorAll('[class*="gap-dimension-2"]')).not.toHaveLength(0);
    expect(container.querySelector(".h-control-height-medium")).toBeTruthy();
    expect(container.querySelector(".min-h-\\[94px\\]")).toBeTruthy();
    expect(container.querySelector(".h-control-height-medium")).toBeTruthy();
  });

  it("uses text bones at 8px and control bones at the shared control radius", () => {
    const { container } = render(<DashboardPanelSkeleton activeSection="profile" linkCount={0} />);
    const bones = [...container.querySelectorAll("[data-skeleton-radius]")];

    expect(bones.length).toBeGreaterThan(0);
    expect(bones.some((bone) => bone.getAttribute("data-skeleton-radius") === "8")).toBe(true);
    expect(bones.some((bone) => bone.getAttribute("data-skeleton-radius") === "10")).toBe(true);
    expect(bones.every((bone) => bone.getAttribute("data-skeleton-radius") !== "16")).toBe(true);
  });

  it("keeps bordered control geometry outside inset content bones", () => {
    const { container } = render(<DashboardPanelSkeleton activeSection="profile" linkCount={0} />);
    const controls = [...container.querySelectorAll("[data-dashboard-control-skeleton]")];

    expect(controls).toHaveLength(6);
    for (const control of controls) {
      expect(control).toHaveClass("border", "border-stroke-control", "bg-background-layer");
      expect(control).not.toHaveAttribute("data-skeleton-radius");
      expect(control.querySelector('[data-skeleton-radius="8"].h-5')).toBeTruthy();
    }
    expect(controls.filter((control) => control.classList.contains("px-dimension-3"))).toHaveLength(
      5,
    );
    expect(controls.find((control) => control.classList.contains("pl-dimension-3"))).toHaveClass(
      "pr-dimension-9",
    );
  });

  it("renders a list row skeleton when the loaded list is empty", () => {
    const { container } = render(
      <DashboardPanelSkeleton activeSection="projects" listItemCount={0} />,
    );

    expect(container.querySelector(".border-dashed")).toBeNull();
    const card = container.querySelector<HTMLElement>("[data-dashboard-list-card]");
    const addAction = container.querySelector<HTMLElement>("[data-dashboard-button-skeleton]");
    expect(card).toBeTruthy();
    expect(addAction).toBeTruthy();
    expect(card).not.toContainElement(addAction);
    expect(container.querySelectorAll("[data-dashboard-list-item-skeleton]")).toHaveLength(1);
    expect(container.querySelector(".h-control-height-small")).toBeTruthy();
  });

  it("matches the known list item count up to the skeleton row limit", () => {
    const { container, rerender } = render(
      <DashboardPanelSkeleton activeSection="positions" listItemCount={2} />,
    );

    expect(container.querySelectorAll("[data-dashboard-list-item-skeleton]")).toHaveLength(2);

    rerender(<DashboardPanelSkeleton activeSection="projects" listItemCount={5} />);

    expect(container.querySelectorAll("[data-dashboard-list-item-skeleton]")).toHaveLength(3);
  });

  it("gives populated project text bones a measurable width", () => {
    const { container } = render(
      <DashboardPanelSkeleton activeSection="projects" listItemCount={2} />,
    );
    const rows = container.querySelectorAll("[data-dashboard-list-item-skeleton]");

    expect(rows).toHaveLength(2);
    for (const row of rows) {
      const textBones = row.querySelectorAll('[data-skeleton-radius="8"].w-full');
      expect(textBones).toHaveLength(3);
      for (const bone of textBones) expect(bone).toHaveClass("w-full");
    }
  });

  it.each(["positions", "educations", "projects", "certifications"] as const)(
    "matches the %s drag handle footprint and icon bone",
    (activeSection) => {
      const { container } = render(
        <DashboardPanelSkeleton activeSection={activeSection} listItemCount={1} />,
      );
      const handle = container.querySelector("[data-dashboard-drag-handle-skeleton]");

      expect(handle).toHaveClass("size-control-height-small");
      expect(handle?.querySelector('[data-skeleton-radius="8"]')).toHaveClass("size-dimension-4");
    },
  );

  it.each(["educations", "certifications"] as const)(
    "mirrors the loaded %s row hierarchy around copy, metadata, and actions",
    (activeSection) => {
      const { container } = render(
        <DashboardPanelSkeleton activeSection={activeSection} listItemCount={1} />,
      );
      const row = container.querySelector("[data-dashboard-list-item-skeleton]");
      const handle = row?.querySelector("[data-dashboard-drag-handle-skeleton]");
      const content = row?.querySelector("[data-dashboard-list-copy-skeleton]");
      const actions = row?.querySelectorAll("[data-dashboard-button-skeleton]");

      expect(row).toHaveClass("min-h-dimension-16", "px-dimension-2", "py-dimension-2");
      expect(handle).toHaveClass("size-control-height-small");
      expect(content?.parentElement).toHaveClass(
        "min-w-0",
        "flex-1",
        "px-dimension-2",
        "py-dimension-1",
      );
      expect(content).toHaveClass("gap-dimension-2", "sm:grid-cols-[minmax(0,1fr)_auto]");
      expect(actions).toHaveLength(2);
    },
  );

  it("stacks settings publication copy above the switch bone", () => {
    const { container } = render(<DashboardPanelSkeleton activeSection="settings" />);
    const publicationCopy = container.querySelector(".min-w-0.flex-1");

    expect(publicationCopy).toBeTruthy();
    expect(publicationCopy?.children).toHaveLength(2);
    expect(publicationCopy?.children[1]).toHaveClass("mt-dimension-1");
    expect(container.querySelector(".h-6.w-\\[38px\\]")).toBeTruthy();
    expect(container.querySelector(".border-t.pt-dimension-5")).toBeTruthy();
  });

  it("renders link rows only when links exist", () => {
    const withoutLinks = render(
      <DashboardPanelSkeleton activeSection="profile" linkCount={0} />,
    ).container;
    const withLinks = render(
      <DashboardPanelSkeleton activeSection="profile" linkCount={2} />,
    ).container;

    expect(withoutLinks.querySelectorAll(".bg-background-neutral-weak")).toHaveLength(0);
    expect(withLinks.querySelectorAll(".bg-background-neutral-weak")).toHaveLength(0);
    expect(withLinks.querySelectorAll("[data-dashboard-link-row-skeleton]")).toHaveLength(2);
  });

  it("matches loaded link-row line boxes without an extra vertical gap", () => {
    const { container } = render(<DashboardPanelSkeleton activeSection="profile" linkCount={1} />);
    const linkRow = container.querySelector("[data-dashboard-link-row-skeleton]");
    const linkCopy = linkRow?.querySelector(".min-w-0.flex-1");

    expect(linkRow).toHaveClass("min-h-dimension-16", "rounded-control", "px-dimension-2");
    expect(linkRow?.querySelector(".size-control-height-small .size-dimension-4")).toBeTruthy();
    expect(linkCopy?.children).toHaveLength(2);
    expect(linkCopy?.children[0]).toHaveClass("h-5");
    expect(linkCopy?.children[1]).toHaveClass("h-4");
    expect(linkCopy?.querySelector(".gap-1")).toBeNull();
  });
});
