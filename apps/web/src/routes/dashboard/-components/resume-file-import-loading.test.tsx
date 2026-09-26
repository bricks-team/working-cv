import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ResumeFileImport } from "./resume-file-import";

vi.mock("~/lib/profile-import", () => {
  throw new Error("Chunk unavailable");
});
vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

it("clears the loading state and allows another selection when the parser chunk fails", async () => {
  const user = userEvent.setup();
  const { container } = render(<ResumeFileImport onImport={vi.fn()} />);
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("Expected the resume input");
  await user.upload(input, new File(["resume"], "resume.pdf", { type: "application/pdf" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("profile_form_resume_file_invalid");
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "profile_form_resume_import_action" })).toBeEnabled(),
  );
  expect(input.value).toBe("");
});
