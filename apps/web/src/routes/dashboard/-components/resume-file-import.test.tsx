import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { parseResumeFile } from "~/lib/profile-import";
import { ResumeFileImport } from "./resume-file-import";

vi.mock("~/lib/profile-import", async (importOriginal) => {
  const original = await importOriginal<typeof import("~/lib/profile-import")>();
  return { ...original, parseResumeFile: vi.fn() };
});

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => (values?: { count?: number }) =>
        values?.count == null ? String(key) : `${String(key)}:${values.count}`,
    },
  ),
}));

describe("ResumeFileImport", () => {
  it("reviews locally parsed items and imports the selected employment type", async () => {
    const user = userEvent.setup();
    const onImport = vi.fn().mockResolvedValue(true);
    vi.mocked(parseResumeFile).mockResolvedValue({
      certifications: [],
      educations: [],
      positions: [
        {
          company: "Acme",
          employmentType: "full-time",
          role: "Engineer",
          showInCv: true,
          startDate: "2024-01",
        },
      ],
      profile: null,
      projects: [],
      warnings: { skippedSections: 0 },
    });

    render(<ResumeFileImport onImport={onImport} />);
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    expect(fileInput).toHaveAttribute("aria-hidden", "true");
    expect(fileInput).toHaveAttribute("tabindex", "-1");
    await user.upload(
      fileInput as HTMLInputElement,
      new File(["resume"], "resume.pdf", { type: "application/pdf" }),
    );
    expect(await screen.findByText("profile_form_resume_review_title")).toBeInTheDocument();
    const employmentType = screen.getByRole("combobox", { name: "position_form_employment_type" });
    await user.click(employmentType);
    await user.click(await screen.findByRole("option", { name: "employment_type_internship" }));
    await user.click(screen.getByRole("button", { name: "profile_form_import_confirm" }));
    await waitFor(() =>
      expect(onImport).toHaveBeenCalledWith(
        expect.objectContaining({
          positions: [expect.objectContaining({ employmentType: "internship" })],
        }),
      ),
    );
  });

  it("reviews and imports recognized LinkedIn profile fields", async () => {
    const user = userEvent.setup();
    const onImport = vi.fn().mockResolvedValue(true);
    const profile = {
      displayName: "Hak Lee",
      headline: "Frontend Engineer",
      links: [{ label: "LinkedIn", url: "https://linkedin.com/in/hak-lee" }],
      location: "대한민국 서울",
      website: "https://haklee.me",
    };
    vi.mocked(parseResumeFile).mockResolvedValue({
      certifications: [],
      educations: [],
      positions: [],
      profile,
      projects: [],
      warnings: { skippedSections: 0 },
    });

    render(<ResumeFileImport onImport={onImport} />);
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    await user.upload(
      fileInput as HTMLInputElement,
      new File(["resume"], "Profile.pdf", { type: "application/pdf" }),
    );

    expect(await screen.findByText("Hak Lee")).toBeInTheDocument();
    expect(screen.getByText("Frontend Engineer · 대한민국 서울")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "profile_form_import_confirm" }));
    await waitFor(() =>
      expect(onImport).toHaveBeenCalledWith(expect.objectContaining({ profile })),
    );
  });
});
