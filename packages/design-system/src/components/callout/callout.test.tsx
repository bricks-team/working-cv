// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Callout } from "./callout";

describe("Callout", () => {
  it("announces critical content as an alert", () => {
    render(
      <Callout role="note" tone="critical">
        Save failed
      </Callout>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Save failed");
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it.each(["neutral", "informative", "warning"] as const)(
    "preserves a caller role without over-announcing %s content",
    (tone) => {
      render(
        <Callout role="note" tone={tone}>
          Review this message
        </Callout>,
      );
      expect(screen.getByRole("note")).toHaveTextContent("Review this message");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    },
  );

  it("supports composed informative feedback anatomy", () => {
    render(
      <Callout
        description="Your changes are now visible."
        link={<a href="/profile">View profile</a>}
        prefixIcon={<span data-testid="prefix-icon" />}
        role="note"
        suffixIcon={<span data-testid="suffix-icon" />}
        title="Profile saved"
        tone="informative"
      />,
    );

    expect(screen.getByRole("note")).toHaveAttribute("data-tone", "informative");
    expect(screen.getByText("Profile saved")).toHaveAttribute("data-callout-title");
    expect(screen.getByText("Your changes are now visible.")).toHaveAttribute(
      "data-callout-description",
    );
    expect(screen.getByRole("link", { name: "View profile" })).toBeVisible();
    expect(screen.getByTestId("prefix-icon")).toBeVisible();
    expect(screen.getByTestId("suffix-icon")).toBeVisible();
  });

  it.each([
    ["neutral", "bg-background-neutral-weak", "text-foreground-neutral"],
    ["informative", "bg-background-info-subtle", "text-foreground-info-contrast"],
    ["warning", "bg-background-warning-subtle", "text-foreground-warning-contrast"],
    ["critical", "bg-background-critical-subtle", "text-foreground-critical-contrast"],
  ] as const)(
    "uses a borderless semantic surface for %s feedback",
    (tone, backgroundClass, foregroundClass) => {
      render(
        <Callout role="note" tone={tone}>
          Message
        </Callout>,
      );

      const callout = screen.getByRole(tone === "critical" ? "alert" : "note");
      expect(callout).toHaveClass("border-0", backgroundClass, foregroundClass);
    },
  );

  it("treats null structured slots as absent", () => {
    render(
      <Callout
        description={null}
        link={null}
        prefixIcon={null}
        suffixIcon={null}
        title="Profile saved"
      >
        Fallback copy
      </Callout>,
    );

    expect(screen.getByText("Profile saved")).toHaveAttribute("data-callout-title");
    expect(screen.queryByText("Fallback copy")).not.toBeInTheDocument();
    expect(document.querySelector("[data-callout-description]")).not.toBeInTheDocument();
  });
});
