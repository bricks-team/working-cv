// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Checkbox, Checkmark } from "./index";

describe("Checkbox", () => {
  it("activates from its visible label and exposes checked state", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Agree" />);

    await user.click(screen.getByText("Agree"));

    expect(screen.getByRole("checkbox", { name: "Agree" })).toBeChecked();
  });

  it("exposes an indeterminate state without naming its mark", () => {
    render(
      <>
        <Checkbox indeterminate label="Some selected" />
        <Checkmark aria-hidden={false} data-testid="mark" />
      </>,
    );

    expect(screen.getByRole("checkbox", { name: "Some selected" })).toBePartiallyChecked();
    expect(screen.getByTestId("mark")).toHaveAttribute("aria-hidden", "true");
  });

  it("supports composed label content", () => {
    render(<Checkbox label={<span>Agree with the terms</span>} />);

    expect(screen.getByRole("checkbox", { name: "Agree with the terms" })).toBeInTheDocument();
  });

  it("exposes native disabled semantics", () => {
    render(<Checkbox disabled label="Agree" />);

    expect(screen.getByRole("checkbox", { name: "Agree" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
