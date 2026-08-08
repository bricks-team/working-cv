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

    expect(screen.getByTestId("snackbar-region")).toHaveClass(
      "fixed",
      "inset-x-0",
      "top-0",
      "pt-[max(0.75rem,env(safe-area-inset-top))]",
    );
    expect(screen.getByTestId("snackbar-region")).toHaveStyle({
      alignItems: "center",
    });
    expect(screen.getByRole("status")).toHaveClass(
      "w-full",
      "max-w-[22.25rem]",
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

  it("uses a compact open motion contract", async () => {
    const user = userEvent.setup();
    renderSnackbar();

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByRole("status")).toHaveAttribute("data-state", "open");
    expect(screen.getByRole("status")).toHaveClass(
      "transition-[opacity,transform]",
      "duration-200",
      "ease-[cubic-bezier(0.16,1,0.3,1)]",
      "motion-reduce:transition-none",
    );
  });

  it("stacks a new message without replacing the current message", async () => {
    const user = userEvent.setup();
    renderSnackbar();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save project" }));

    const messages = screen.getAllByRole("status");
    expect(messages).toHaveLength(2);
    expect(messages[0]).toHaveTextContent("Profile saved");
    expect(messages[1]).toHaveTextContent("Project saved");
    expect(screen.getByTestId("snackbar-region")).toHaveStyle({ gap: "var(--dimension-2)" });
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
      expect(screen.getByText("Profile saved").closest("[data-state]")).toHaveAttribute(
        "data-state",
        "closed",
      );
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
      const exitingSnackbar = screen.getByText("Profile saved").closest("[data-state]");
      expect(exitingSnackbar).toHaveAttribute("data-state", "closed");
      act(() => vi.advanceTimersByTime(200));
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
      expect(screen.getByText("Profile saved").closest("[data-state]")).toHaveAttribute(
        "data-state",
        "closed",
      );
      act(() => vi.advanceTimersByTime(200));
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
