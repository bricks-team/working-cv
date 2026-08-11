import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ListSectionEditor } from "./list-section-editor";

it("preloads the editor when its action receives intent", async () => {
  const user = userEvent.setup();
  const onEditorIntent = vi.fn();

  render(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[] as { id: string; title: string }[]}
      onEditorIntent={onEditorIntent}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={() => null}
    />,
  );

  await user.tab();

  expect(screen.getByRole("button", { name: "Add project" })).toHaveFocus();
  expect(onEditorIntent).toHaveBeenCalled();
});

it("keeps the add action outside the list card for every list state", () => {
  const { container, rerender } = render(
    <ListSectionEditor<{ id: string; title: string }>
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
  expect(emptyCard).toHaveClass(
    "h-[calc(var(--dimension-16)+var(--dimension-8))]",
    "px-dimension-3",
    "py-dimension-3",
    "sm:h-dimension-16",
    "sm:px-dimension-2",
    "sm:py-dimension-2",
  );
  expect(screen.getByText("No projects").parentElement).toHaveClass(
    "h-full",
    "justify-center",
    "p-0",
    "px-dimension-6",
  );

  rerender(
    <ListSectionEditor
      addLabel="Add project"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No projects"
      getTitle={(item) => item.title}
      items={[{ id: "project-1", title: "Portfolio" }]}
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
  expect(screen.getByRole("heading", { name: "Edit Engineer" })).toBeVisible();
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

it("does not confuse an item ID with the add state", async () => {
  const user = userEvent.setup();

  render(
    <ListSectionEditor
      addLabel="Add position"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No positions"
      getTitle={(item) => item.title}
      items={[{ id: "new", title: "New Company" }]}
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

it("shows supporting details and period metadata inside one cohesive row", () => {
  const { container } = render(
    <ListSectionEditor
      addLabel="Add position"
      deleteLabel="Delete"
      editLabel="Edit"
      emptyLabel="No positions"
      getDescription={() => "Analytical Engines · London"}
      getMetadata={() => "2024-01 – Present"}
      getTitle={(item) => item.title}
      items={[{ id: "position-1", title: "Engineer" }]}
      onReorder={vi.fn()}
      onRequestDelete={vi.fn()}
      renderEditor={() => null}
    />,
  );

  expect(screen.getByText("Analytical Engines · London")).toHaveClass("text-caption");
  expect(screen.getByText("2024-01 – Present")).toHaveClass("tabular-nums");
  expect(container.querySelector("[data-sortable-row]")).toHaveClass(
    "border-border",
    "bg-background-layer-elevated",
    "h-[calc(var(--dimension-16)+var(--dimension-8))]",
    "px-dimension-3",
    "py-dimension-3",
    "[@media(hover:hover)]:hover:bg-background-neutral-weak-hover",
  );
  expect(container.querySelector("[data-sortable-row] .border-b")).toBeNull();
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
