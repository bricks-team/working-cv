import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FocusedPageShell } from "../focused-page-shell";

describe("FocusedPageShell", () => {
  it("provides a labeled focused-flow region with a bounded content column", () => {
    render(
      <FocusedPageShell aria-label="Create your profile" contentSize="narrow">
        <form>Profile form</form>
      </FocusedPageShell>,
    );

    expect(screen.getByRole("region", { name: "Create your profile" })).toHaveClass("min-h-dvh");
    expect(screen.getByText("Profile form").parentElement).toHaveClass("max-w-90");
  });
});
