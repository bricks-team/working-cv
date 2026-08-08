// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CvView } from "../cv-view";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^cv_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

describe("CvView", () => {
  it("aligns the public profile and resume sections to one editorial column", () => {
    render(<CvView positions={[]} profile={null} projects={[]} username="ada" />);

    const profileHeading = screen.getByRole("heading", { name: "ada" });
    const profileHeader = profileHeading.closest("section");
    const view = profileHeader?.parentElement;

    expect(profileHeader).toHaveClass("w-full", "text-left");
    expect(profileHeader).toHaveStyle({ alignItems: "flex-start", flexDirection: "column" });
    expect(profileHeader).not.toHaveClass("max-w-[42rem]");
    expect(view).toHaveClass("mx-auto", "w-full", "max-w-4xl", "min-w-0");
    expect(view).toHaveAttribute("data-public-cv");
  });

  it("keeps long profile content inside the left-aligned column", () => {
    render(
      <CvView
        positions={[]}
        profile={{
          displayName: "A very long display name that must remain within the profile column",
          headline: "A long professional headline that should wrap with balanced lines",
          bio: "A long profile biography that should keep balanced lines while remaining centered in the public profile header",
          links: [{ label: "A very long social profile label", url: "https://example.com/social" }],
          location: "A very long location name that must wrap inside the profile column",
          skills: ["A very long skill label that must wrap inside the profile column"],
          website: "https://example.com/a-very-long-profile-path",
        }}
        projects={[]}
        username="ada"
      />,
    );

    expect(screen.getByRole("heading")).toHaveClass(
      "w-full",
      "max-w-full",
      "break-words",
      "text-balance",
    );
    const heading = screen.getByRole("heading");
    expect(heading.closest("section")).toHaveAttribute("aria-labelledby", heading.id);
    expect(
      screen.getByRole("region", {
        name: "A very long display name that must remain within the profile column",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("A long professional headline that should wrap with balanced lines"),
    ).toHaveClass("w-full", "text-pretty");
    expect(
      screen.getByText(
        "A long profile biography that should keep balanced lines while remaining centered in the public profile header",
      ),
    ).toHaveClass("w-full", "text-pretty");
    expect(
      screen.getByRole("link", { name: "website: example.com/a-very-long-profile-path" }),
    ).toHaveClass("min-w-0", "max-w-full", "break-words", "[overflow-wrap:anywhere]");
    expect(screen.getByRole("link", { name: "A very long social profile label" })).toHaveClass(
      "max-w-[min(18rem,calc(100vw-3rem))]",
    );
    expect(screen.getByText("A very long social profile label")).toHaveClass("truncate");
    expect(screen.getByRole("link", { name: "A very long social profile label" })).toHaveAttribute(
      "title",
      "A very long social profile label",
    );
    expect(
      screen.getByText("A very long location name that must wrap inside the profile column"),
    ).toHaveClass("min-w-0", "max-w-full", "break-words");
    expect(
      screen.getByText("A very long location name that must wrap inside the profile column")
        .parentElement,
    ).toHaveClass("gap-x-dimension-2", "leading-relaxed");
    expect(
      screen.getByText("A very long location name that must wrap inside the profile column")
        .parentElement,
    ).toHaveStyle({ alignItems: "baseline", justifyContent: "flex-start" });
    const metadataSeparator = document.querySelector("[data-public-cv-metadata-separator]");
    expect(metadataSeparator).toHaveTextContent("·");
    expect(metadataSeparator).toHaveAttribute("aria-hidden", "true");
    expect(metadataSeparator).toHaveClass("text-text-tertiary");
    expect(
      screen.getByText("A very long skill label that must wrap inside the profile column"),
    ).toHaveClass("truncate");
  });

  it("omits the metadata separator unless location and website are both present", () => {
    const { rerender } = render(
      <CvView
        positions={[]}
        profile={{ website: "https://example.com" }}
        projects={[]}
        username="ada"
      />,
    );

    expect(document.querySelector("[data-public-cv-profile-metadata]")).toBeInTheDocument();
    expect(document.querySelector("[data-public-cv-metadata-separator]")).toBeNull();

    rerender(<CvView positions={[]} profile={{}} projects={[]} username="ada" />);

    expect(document.querySelector("[data-public-cv-profile-metadata]")).toBeNull();
  });

  it("keeps resume metadata in a stable column and makes project titles the link", () => {
    render(
      <CvView
        positions={[
          {
            company: "Acme",
            endDate: "2025-06",
            id: "position-1",
            location: "Seoul",
            role: "Engineer",
            startDate: "2024-01",
          },
        ]}
        profile={null}
        projects={[
          {
            id: "project-1",
            startDate: "2025-01",
            title: "Public roadmap",
            url: "https://example.com/roadmap",
          },
        ]}
        username="ada"
      />,
    );

    const entries = document.querySelectorAll("[data-public-cv-entry]");
    expect(entries).toHaveLength(2);
    for (const entry of entries) {
      expect(entry).toHaveClass("sm:grid-cols-[9rem_minmax(0,1fr)]", "sm:gap-x-dimension-10");
    }
    expect(screen.getByText("2024-01 – 2025-06")).toHaveClass("tabular-nums");
    expect(screen.getByRole("heading", { level: 3, name: "Acme" })).toHaveClass(
      "text-text-primary",
    );
    expect(screen.getByText("Engineer")).toHaveClass("text-text-secondary");
    expect(screen.getByRole("link", { name: "Public roadmap" })).toHaveAttribute(
      "href",
      "https://example.com/roadmap",
    );
    expect(screen.queryByText("link")).not.toBeInTheDocument();
  });

  it("keeps profile heading relationships unique across multiple views", () => {
    render(
      <>
        <CvView positions={[]} profile={null} projects={[]} username="ada" />
        <CvView positions={[]} profile={null} projects={[]} username="grace" />
      </>,
    );

    const headings = screen.getAllByRole("heading");
    expect(headings).toHaveLength(2);
    const firstHeading = headings[0];
    const secondHeading = headings[1];
    expect(firstHeading).toBeDefined();
    expect(secondHeading).toBeDefined();
    expect(firstHeading?.id).not.toBe(secondHeading?.id);
    expect(firstHeading?.closest("section")).toHaveAttribute("aria-labelledby", firstHeading?.id);
    expect(secondHeading?.closest("section")).toHaveAttribute("aria-labelledby", secondHeading?.id);
  });
});
