import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ListSectionEditor } from "../list-section-editor";

vi.mock("~/lib/i18n", () => ({
  useTranslations: () => (key: string) => key,
}));

it("exposes keyboard-accessible edit and delete actions", async () => {
  const user = userEvent.setup();
  const onRequestDelete = vi.fn();

  render(
    <ListSectionEditor
      addLabel="Add position"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No positions"
      getTitle={(item) => item.title}
      items={[{ id: "position-1", title: "Engineer" }]}
      onReorder={vi.fn()}
      onRequestDelete={onRequestDelete}
      renderEditor={({ mode }) => <p>{mode === "edit" ? "Editing position" : "New position"}</p>}
    />,
  );

  expect(screen.getByText("Engineer")).toBeVisible();

  screen.getByRole("button", { name: "Edit Engineer" }).focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("dialog", { name: "Edit Engineer" })).toBeInTheDocument();
  expect(screen.getByText("Editing position")).toBeInTheDocument();

  render(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[{ id: "project-1", title: "Portfolio" }]}
      onReorder={vi.fn()}
      onRequestDelete={onRequestDelete}
      renderEditor={() => null}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Delete Portfolio" }));
  expect(onRequestDelete).toHaveBeenCalledWith("project-1");
});

it("restores focus to the exact action after canceling or dismissing an editor", async () => {
  const user = userEvent.setup();

  render(
    <ListSectionEditor
      addLabel="Add position"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No positions"
      getTitle={(item) => item.title}
      items={[{ id: "position-1", title: "Engineer" }]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={({ onCancel }) => (
        <button onClick={onCancel} type="button">
          Cancel editor
        </button>
      )}
    />,
  );

  const editAction = screen.getByRole("button", { name: "Edit Engineer" });
  await user.click(editAction);
  await user.click(screen.getByRole("button", { name: "Cancel editor" }));
  expect(editAction).toHaveFocus();

  const addAction = screen.getByRole("button", { name: "Add position" });
  await user.click(addAction);
  await user.keyboard("{Escape}");
  expect(addAction).toHaveFocus();
});

it("restores focus to the invoking action after saving an editor", async () => {
  const user = userEvent.setup();

  render(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[{ id: "project-1", title: "Portfolio" }]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={({ onDone }) => (
        <button onClick={onDone} type="button">
          Save editor
        </button>
      )}
    />,
  );

  const editAction = screen.getByRole("button", { name: "Edit Portfolio" });
  await user.click(editAction);
  await user.click(screen.getByRole("button", { name: "Save editor" }));
  expect(editAction).toHaveFocus();
});
