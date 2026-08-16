// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Accordion } from "./accordion";

function Example({ onValueChange = vi.fn() }: { onValueChange?: (value: string[]) => void }) {
  return (
    <Accordion.Root onValueChange={onValueChange}>
      <Accordion.Item value="security">
        <Accordion.Header>
          <Accordion.Trigger>
            How is my CV protected?
            <Accordion.Chevron />
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>
          <p>Private CV content is encrypted.</p>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion.Root>
  );
}

describe("Accordion", () => {
  it("connects the trigger and panel and toggles with the keyboard", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);

    const trigger = screen.getByRole("button", { name: "How is my CV protected?" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Private CV content is encrypted.")).not.toBeInTheDocument();

    trigger.focus();
    await user.keyboard("{Enter}");

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Private CV content is encrypted.")).toBeInTheDocument();
    expect(onValueChange).toHaveBeenLastCalledWith(["security"], expect.anything());

    await user.keyboard(" ");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
  });

  it("supports multiple expanded items", async () => {
    const user = userEvent.setup();
    render(
      <Accordion.Root multiple>
        {[
          ["first", "First answer"],
          ["second", "Second answer"],
        ].map(([value, answer]) => (
          <Accordion.Item key={value} value={value}>
            <Accordion.Header>
              <Accordion.Trigger>{value}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>{answer}</Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>,
    );

    await user.click(screen.getByRole("button", { name: "first" }));
    await user.click(screen.getByRole("button", { name: "second" }));

    expect(screen.getByRole("button", { name: "first" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "second" })).toHaveAttribute("aria-expanded", "true");
  });

  it("keeps the answer visually separated from the trigger row", () => {
    render(<Example />);

    expect(screen.getByRole("button", { name: "How is my CV protected?" })).toHaveClass(
      "min-h-control-height-medium",
      "py-dimension-3",
    );
    expect(screen.queryByText("Private CV content is encrypted.")).not.toBeInTheDocument();
  });
});
