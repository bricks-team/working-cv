import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ListSectionEditor } from "./list-section-editor";

it("shows a save error inside the active editor dialog", async () => {
  const user = userEvent.setup();
  render(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="Empty"
      error="Save failed. Try again."
      getTitle={(item) => item.title}
      items={[{ id: "project", title: "Portfolio", showInCv: true }]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={() => <input aria-label="Title" />}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Edit Portfolio" }));
  expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent(
    "Save failed. Try again.",
  );
});

it("keeps the add action outside the list card for every list state", () => {
  const { container, rerender } = render(
    <ListSectionEditor<{ id: string; showInCv: boolean; title: string }>
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={() => null}
    />,
  );

  const emptyCard = container.querySelector("[data-dashboard-list-card]");
  const emptyAddAction = screen.getByRole("button", { name: "Add project" });
  expect(emptyCard).toBeTruthy();
  expect(emptyCard).toHaveAttribute("data-dashboard-list-empty");
  expect(emptyCard).not.toContainElement(emptyAddAction);

  rerender(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[{ id: "project-1", showInCv: true, title: "Portfolio" }]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={() => null}
    />,
  );

  const populatedCard = container.querySelector("[data-dashboard-list-card]");
  expect(populatedCard).toBeTruthy();
  expect(populatedCard).not.toHaveAttribute("data-dashboard-list-empty");
  expect(populatedCard).not.toContainElement(screen.getByRole("button", { name: "Add project" }));
});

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
      items={[{ id: "position-1", showInCv: true, title: "Engineer" }]}
      onReorder={vi.fn()}
      onRequestDelete={onRequestDelete}
      renderEditor={({ mode }) => <p>{mode === "edit" ? "Editing position" : "New position"}</p>}
    />,
  );

  expect(screen.getByText("Engineer")).toBeVisible();

  screen.getByRole("button", { name: "Edit Engineer" }).focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("dialog", { name: "Edit Engineer" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Edit Engineer" })).toBeVisible();
  expect(screen.getByText("Editing position")).toBeInTheDocument();

  render(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[{ id: "project-1", showInCv: true, title: "Portfolio" }]}
      onReorder={vi.fn()}
      onRequestDelete={onRequestDelete}
      renderEditor={() => null}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Delete Portfolio" }));
  expect(onRequestDelete).toHaveBeenCalledWith("project-1");
});

it("does not confuse an item ID with the add state", async () => {
  const user = userEvent.setup();

  render(
    <ListSectionEditor
      addLabel="Add position"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No positions"
      getTitle={(item) => item.title}
      items={[{ id: "new", showInCv: true, title: "New Company" }]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={({ item, mode }) => (
        <p>{mode === "edit" ? `Editing ${item?.title}` : "Adding position"}</p>
      )}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Edit New Company" }));

  expect(screen.getByText("Editing New Company")).toBeInTheDocument();
});

it("marks items that are kept in the editor but hidden from the CV", () => {
  render(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[{ id: "project-1", showInCv: false, title: "Internal project" }]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={() => null}
    />,
  );

  expect(screen.getByText("Hidden from CV")).toBeVisible();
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
      items={[{ id: "position-1", showInCv: true, title: "Engineer" }]}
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
      items={[{ id: "project-1", showInCv: true, title: "Portfolio" }]}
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
