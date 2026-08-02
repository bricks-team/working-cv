// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("presents a heading, optional description, and action as one empty surface", () => {
    render(
      <EmptyState
        action={<button type="button">Add item</button>}
        description="Start by adding your first item."
        title="Nothing here yet"
      />,
    );

    expect(screen.getByRole("heading", { name: "Nothing here yet" })).toBeVisible();
    expect(screen.getByText("Start by adding your first item.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add item" })).toBeVisible();
  });
});
