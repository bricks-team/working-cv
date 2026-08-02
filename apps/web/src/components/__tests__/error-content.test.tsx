// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorContent } from "../error-content";

describe("ErrorContent", () => {
  it("keeps recovery copy quiet while preserving alert semantics", async () => {
    const retry = vi.fn();
    render(
      <ErrorContent
        description="Please try again in a moment."
        goHome="Go home"
        retry={retry}
        title="Something went wrong"
        tryAgain="Try again"
      />,
    );

    const description = screen.getByRole("alert");
    await waitFor(() => expect(description).toBeVisible());
    expect(description).toHaveTextContent("Please try again in a moment.");
    expect(description.tagName).toBe("P");
    const tryAgain = screen.getByRole("button", { name: "Try again" });
    expect(tryAgain).toBeInTheDocument();
    fireEvent.click(tryAgain);
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Go home" })).toBeInTheDocument();
  });
});
