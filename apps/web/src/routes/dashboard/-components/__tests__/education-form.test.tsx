import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { EducationForm } from "../education-form";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^education_form_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

it("requires an institution and submits normalized education data", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<EducationForm onSave={onSave} />);

  const institution = screen.getByRole("textbox", { name: "institution" });
  await user.click(screen.getByRole("button", { name: "add" }));
  expect(onSave).not.toHaveBeenCalled();

  await user.type(institution, "Design University");
  await user.type(screen.getByRole("textbox", { name: "degree" }), "Bachelor's");
  await user.type(screen.getByRole("textbox", { name: "fieldOfStudy" }), "Industrial Design");
  await user.click(screen.getByRole("button", { name: "add" }));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      degree: "Bachelor's",
      fieldOfStudy: "Industrial Design",
      institution: "Design University",
    }),
  );
});
