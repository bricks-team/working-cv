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
