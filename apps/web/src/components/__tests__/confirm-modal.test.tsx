import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ConfirmModal } from "../confirm-modal";

it("requires an explicit destructive confirmation", async () => {
  const user = userEvent.setup();
  const onCancel = vi.fn();
  const onConfirm = vi.fn();

  render(
    <ConfirmModal
      cancelLabel="Cancel"
      confirmLabel="Delete"
      message="This action cannot be undone."
      onCancel={onCancel}
      onConfirm={onConfirm}
      open
      title="Delete position?"
    />,
  );

  expect(screen.getByRole("dialog", { name: "Delete position?" })).toBeInTheDocument();
  expect(onConfirm).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onCancel).not.toHaveBeenCalled();
});
