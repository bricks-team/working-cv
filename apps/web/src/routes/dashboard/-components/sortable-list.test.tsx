import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SortableList } from "./sortable-list";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^accessibility_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

afterEach(() => vi.restoreAllMocks());

it("reorders items with the keyboard drag action", async () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const item = this.closest("li");
      const index = item ? [...(item.parentElement?.children ?? [])].indexOf(item) : 0;
      const top = index * 40;
      return {
        bottom: top + 40,
        height: 40,
        left: 0,
        right: 200,
        top,
        width: 200,
        x: 0,
        y: top,
        toJSON: () => undefined,
      };
    },
  );
  const onReorder = vi.fn();
  render(
    <SortableList
      items={[
        { id: "first", label: "First" },
        { id: "second", label: "Second" },
      ]}
      keyExtractor={(item) => item.id}
      onReorder={onReorder}
      renderItem={(item) => item.label}
    />,
  );

  const firstHandle = screen.getAllByRole("button", { name: "dragToReorder" })[0];
  if (!firstHandle) throw new Error("Expected a keyboard drag handle.");
  firstHandle.focus();
  fireEvent.keyDown(firstHandle, { code: "Space", key: " " });
  await waitFor(() => expect(firstHandle).toHaveAttribute("aria-pressed", "true"));
  fireEvent.keyDown(firstHandle, { code: "ArrowDown", key: "ArrowDown" });
  fireEvent.keyDown(firstHandle, { code: "Space", key: " " });

  await waitFor(() => expect(onReorder).toHaveBeenCalledWith(0, 1));
});

it("rolls back a failed reorder and disables another drag while saving", async () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const item = this.closest("li");
      const index = item ? [...(item.parentElement?.children ?? [])].indexOf(item) : 0;
      return {
        bottom: index * 40 + 40,
        height: 40,
        left: 0,
        right: 200,
        top: index * 40,
        width: 200,
        x: 0,
        y: index * 40,
        toJSON: () => undefined,
      };
    },
  );
  let finish: (saved: boolean) => void = () => undefined;
  const onReorder = vi.fn(
    () =>
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <SortableList
      items={[
        { id: "a", label: "First" },
        { id: "b", label: "Second" },
      ]}
      keyExtractor={(item) => item.id}
      onReorder={onReorder}
      renderItem={(item) => item.label}
    />,
  );
  const first = screen.getAllByRole("button", { name: "dragToReorder" })[0];
  if (!first) throw new Error("Expected a drag handle");
  first.focus();
  fireEvent.keyDown(first, { code: "Space", key: " " });
  await waitFor(() => expect(first).toHaveAttribute("aria-pressed", "true"));
  fireEvent.keyDown(first, { code: "ArrowDown", key: "ArrowDown" });
  fireEvent.keyDown(first, { code: "Space", key: " " });
  await waitFor(() => expect(onReorder).toHaveBeenCalledOnce());
  expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Second");
  expect(screen.getAllByRole("button", { name: "dragToReorder" })[0]).toBeDisabled();
  finish(false);
  await waitFor(() => expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("First"));
  expect(screen.getAllByRole("button", { name: "dragToReorder" })[0]).not.toBeDisabled();
});
