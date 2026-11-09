import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { PaperForm } from "./paper-form";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

it("requires a title and saves optional research metadata and visibility", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(true);
  render(<PaperForm onSave={onSave} />);
  await user.click(screen.getByRole("button", { name: "paper_form_add" }));
  expect(onSave).not.toHaveBeenCalled();
  await user.type(screen.getByRole("textbox", { name: "paper_form_title" }), "Reliable systems");
  await user.type(screen.getByRole("textbox", { name: "paper_form_authors" }), "A. Author");
  await user.type(
    screen.getByRole("textbox", { name: "paper_form_description" }),
    "Research summary",
  );
  await user.click(screen.getByRole("checkbox", { name: "item_visibility_show_in_cv" }));
  await user.click(screen.getByRole("button", { name: "paper_form_add" }));
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Reliable systems",
      authors: "A. Author",
      description: "Research summary",
      showInCv: false,
    }),
  );
});

it("edits a saved publication month through the shared month picker", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(true);
  render(
    <PaperForm
      initial={{ id: "paper", title: "Research", startDate: "2026-06", showInCv: true }}
      mode="edit"
      onSave={onSave}
    />,
  );
  const trigger = screen.getByRole("button", { name: /^paper_form_issue_date/ });
  expect(trigger).toHaveTextContent("2026-06");
  await user.click(trigger);
  await user.click(screen.getByRole("button", { name: "July 2026" }));
  expect(trigger).toHaveTextContent("2026-07");
  await user.click(screen.getByRole("button", { name: "paper_form_update" }));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ startDate: "2026-07" }));
});
