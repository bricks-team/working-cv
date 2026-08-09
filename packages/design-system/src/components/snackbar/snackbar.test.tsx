// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSnackbar, SnackbarProvider } from "./snackbar";
import { describe, expect, it, vi } from "vitest";

function Trigger() {
  const snackbar = useSnackbar();
  return (
    <>
      <button onClick={() => snackbar.create({ message: "Profile saved" })} type="button">
        Save
      </button>
      <button
        onClick={() => snackbar.create({ message: "Project saved", variant: "positive" })}
        type="button"
      >
        Save project
      </button>
      <button
        onClick={() => snackbar.create({ message: "Publishing failed", variant: "danger" })}
        type="button"
      >
        Fail publishing
      </button>
    </>
  );
}

function renderSnackbar() {
  return render(
    <SnackbarProvider closeLabel="Close notification" timeout={4000}>
      <Trigger />
    </SnackbarProvider>,
  );
}

describe("SnackbarProvider", () => {
  it("announces a positive message with status semantics", async () => {
    const user = userEvent.setup();
    renderSnackbar();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByTestId("snackbar-region")).toHaveClass("fixed", "inset-x-0", "top-0");
    expect(screen.getByRole("status")).toHaveClass(
      "w-full",
      "py-dimension-2",
      "pr-dimension-2",
      "pl-dimension-3",
    );
    expect(screen.getByRole("status")).not.toHaveClass("min-h-control-height-medium");
    expect(screen.getByRole("status")).toHaveTextContent("Profile saved");
    expect(screen.getByRole("button", { name: "Close notification" })).toHaveClass(
      "size-dimension-7",
      "before:-inset-2",
    );
  });

  it("uses a transform-positioned managed stack", async () => {
    const user = userEvent.setup();
    renderSnackbar();

    await user.click(screen.getByRole("button", { name: "Save" }));

    const root = screen.getByRole("status").closest("[data-snackbar]");
    expect(root).toHaveAttribute("data-state", "open");
    expect(root).toHaveStyle({ "--toast-offset-y": "0px" });
    expect(root).not.toHaveStyle({ gridTemplateRows: "1fr" });
  });

  it("announces a danger message with alert semantics", async () => {
    const user = userEvent.setup();
    renderSnackbar();

    await user.click(screen.getByRole("button", { name: "Fail publishing" }));

    const content = document.querySelector("[data-snackbar-content]");
    expect(content).toHaveAttribute("role", "alert");
    expect(content).toHaveAttribute("aria-live", "assertive");
    expect(content).toHaveClass("bg-background-critical", "text-foreground-on-critical");
  });

  it("stacks a new message without replacing the current message", async () => {
    const user = userEvent.setup();
    renderSnackbar();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save project" }));

    const messages = screen.getAllByRole("status");
    expect(messages).toHaveLength(2);
    expect(messages[0]).toHaveTextContent("Project saved");
    expect(messages[1]).toHaveTextContent("Profile saved");
  });

  it("keeps an independent timeout for each stacked message", () => {
    vi.useFakeTimers();
    try {
      renderSnackbar();
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      act(() => vi.advanceTimersByTime(3000));
      fireEvent.click(screen.getByRole("button", { name: "Save project" }));

      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getByRole("status")).toHaveTextContent("Project saved");
      expect(screen.queryByText("Profile saved")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(3000));
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("supports manual dismissal", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup();
    try {
      renderSnackbar();

      await user.click(screen.getByRole("button", { name: "Save" }));
      await user.click(screen.getByRole("button", { name: "Close notification" }));

      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(screen.queryByText("Profile saved")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("automatically dismisses after the configured timeout", async () => {
    vi.useFakeTimers();
    try {
      renderSnackbar();
      fireEvent.click(screen.getByRole("button", { name: "Save" }));

      expect(screen.getByRole("status")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(4000));

      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(screen.queryByText("Profile saved")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("pauses dismissal while the snackbar is hovered", () => {
    vi.useFakeTimers();
    try {
      renderSnackbar();
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      const status = screen.getByRole("status");

      fireEvent.mouseEnter(status);
      act(() => vi.advanceTimersByTime(4000));
      expect(screen.getByRole("status")).toBeInTheDocument();

      fireEvent.mouseLeave(status);
      act(() => vi.advanceTimersByTime(4000));
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserves the remaining timeout when interaction pauses it", () => {
    vi.useFakeTimers();
    try {
      renderSnackbar();
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      const status = screen.getByRole("status");

      act(() => vi.advanceTimersByTime(3000));
      fireEvent.mouseEnter(status);
      act(() => vi.advanceTimersByTime(3000));
      expect(screen.getByRole("status")).toBeInTheDocument();

      fireEvent.mouseLeave(status);
      act(() => vi.advanceTimersByTime(999));
      expect(screen.getByRole("status")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
