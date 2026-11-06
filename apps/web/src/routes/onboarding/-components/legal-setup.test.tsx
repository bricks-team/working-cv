import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { LegalSetup } from "./legal-setup";

it("requires explicit consent and allows retry after a failed save", async () => {
  const user = userEvent.setup();
  const fetch = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response("failed", { status: 500 }));
  render(<LegalSetup />);
  expect(screen.getByRole("heading", { name: "Review the terms" })).toBeVisible();
  const submit = screen.getByRole("button", { name: "Continue" });
  expect(submit).toBeDisabled();
  await user.click(screen.getByRole("checkbox"));
  await user.click(submit);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(submit).toBeEnabled();
  await user.click(submit);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:8787/api/legal-acceptance",
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      body: expect.stringContaining('"termsAccepted":true'),
    }),
  );
});
