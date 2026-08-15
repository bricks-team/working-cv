import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { CertificationForm } from "./certification-form";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^certification_form_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

it("requires the credential name and issuer before saving", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<CertificationForm onSave={onSave} />);

  expect(screen.getByRole("checkbox", { name: "itemVisibilityShowInCv" })).toBeChecked();

  const name = screen.getByRole("textbox", { name: "name" });
  const issuer = screen.getByRole("textbox", { name: "issuer" });
  await user.click(screen.getByRole("button", { name: "add" }));
  expect(onSave).not.toHaveBeenCalled();

  await user.type(name, "Service Design");
  await user.type(issuer, "Learning Guild");
  await user.type(screen.getByRole("textbox", { name: "credentialId" }), "CERT-42");
  await user.click(screen.getByRole("button", { name: "add" }));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      credentialId: "CERT-42",
      issuer: "Learning Guild",
      name: "Service Design",
    }),
  );
});
