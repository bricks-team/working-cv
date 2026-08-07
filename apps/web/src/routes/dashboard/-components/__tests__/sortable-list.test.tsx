import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SortableList } from "../sortable-list";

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
  expect(firstHandle.parentElement).toHaveStyle({ alignItems: "center" });
  firstHandle.focus();
  fireEvent.keyDown(firstHandle, { code: "Space", key: " " });
  await waitFor(() => expect(firstHandle).toHaveAttribute("aria-pressed", "true"));
  expect(firstHandle.closest("li")).toHaveAttribute("data-dragging", "true");
  expect(document.querySelector("[data-sortable-row] .ring-1")).toBeNull();
  fireEvent.keyDown(firstHandle, { code: "ArrowDown", key: "ArrowDown" });
  fireEvent.keyDown(firstHandle, { code: "Space", key: " " });

  await waitFor(() => expect(onReorder).toHaveBeenCalledWith(0, 1));
});
