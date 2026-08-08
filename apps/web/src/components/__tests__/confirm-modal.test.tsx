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

  const dialog = screen.getByRole("dialog", { name: "Delete position?" });
  expect(dialog).toHaveClass("border-stroke-neutral");
  expect(dialog.querySelector("[data-dialog-header]")).toHaveClass("px-dimension-5");
  expect(dialog.querySelector("[data-dialog-body]")).toHaveClass("p-dimension-5");
  expect(dialog.querySelector("[data-dialog-footer]")).toHaveClass(
    "px-dimension-5",
    "py-dimension-4",
  );
  expect(onConfirm).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onCancel).not.toHaveBeenCalled();
});
