import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeedbackPageContent } from "../feedback-page-content";

describe("FeedbackPageContent", () => {
  it("groups feedback actions after the alert description", () => {
    render(
      <FeedbackPageContent
        actions={<button type="button">Return home</button>}
        description="The page is unavailable."
        descriptionRole="alert"
        title="Page unavailable"
      />,
    );

    expect(screen.getByRole("heading", { name: "Page unavailable" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("The page is unavailable.");
    expect(screen.getByRole("button", { name: "Return home" })).toBeInTheDocument();
  });
});
