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
  it("centers the public profile within a readable content column", () => {
    render(<CvView positions={[]} profile={null} projects={[]} username="ada" />);

    const profileHeading = screen.getByRole("heading", { name: "ada" });
    const profileHeader = profileHeading.closest("section");
    const view = profileHeader?.parentElement;
    const centeredView = view?.parentElement;

    expect(profileHeader).toHaveClass("mx-auto", "w-full", "max-w-prose", "items-center");
    expect(view).toHaveClass("mx-auto", "w-full", "max-w-3xl", "min-w-0");
    expect(centeredView).toHaveClass("mx-auto", "w-full", "max-w-3xl", "min-w-0");
  });

  it("keeps long profile content inside the centered column", () => {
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
    ).toHaveClass("w-full", "max-w-[50ch]", "text-pretty");
    expect(
      screen.getByText(
        "A long profile biography that should keep balanced lines while remaining centered in the public profile header",
      ),
    ).toHaveClass("w-full", "max-w-[65ch]", "text-pretty");
    expect(
      screen.getByRole("link", { name: "website: example.com/a-very-long-profile-path" }),
    ).toHaveClass("min-w-0", "max-w-full", "break-words", "[overflow-wrap:anywhere]");
    expect(screen.getByRole("link", { name: "A very long social profile label" })).toHaveClass(
      "max-w-[min(18rem,calc(100vw-4rem))]",
    );
    expect(screen.getByText("A very long social profile label")).toHaveClass("truncate");
    expect(screen.getByText("A very long social profile label")).toHaveAttribute(
      "title",
      "A very long social profile label",
    );
    expect(
      screen.getByText("A very long location name that must wrap inside the profile column"),
    ).toHaveClass("min-w-0", "max-w-full", "break-words");
    expect(
      screen.getByText("A very long location name that must wrap inside the profile column")
        .parentElement,
    ).toHaveClass("max-w-prose", "leading-relaxed");
    expect(
      screen.getByText("A very long skill label that must wrap inside the profile column"),
    ).toHaveClass("min-w-0", "max-w-full", "break-words", "[overflow-wrap:anywhere]");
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
