import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import { PdfExportOptionsModal } from "./pdf-export-options-modal";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () => String(key),
    },
  ),
}));

const data: CvPdfData = {
  avatarUrl: "https://example.com/avatar.png",
  certifications: [],
  educations: [],
  positions: [
    {
      company: "Analytical Engines",
      employmentType: "full-time",
      id: "position-1",
      role: "Engineer",
      showInCv: true,
      startDate: "2020-01",
    },
  ],
  profile: { displayName: "Ada Lovelace" },
  projects: [{ id: "project-1", showInCv: true, title: "Private launch" }],
  username: "ada",
};

describe("PdfExportOptionsModal", () => {
  it.each([
    { displayName: "   ", expectedName: "ada" },
    { displayName: "  Ada Lovelace  ", expectedName: "Ada Lovelace" },
  ])("previews the same name as the PDF for '$displayName'", ({ displayName, expectedName }) => {
    render(
      <PdfExportOptionsModal
        data={{ ...data, profile: { displayName } }}
        onConfirm={vi.fn().mockResolvedValue(true)}
        onOpenChange={vi.fn()}
        open
      />,
    );

    const preview = screen.getByRole("figure", {
      name: "profile_form_export_pdf_appearance_preview",
    });
    expect(within(preview).getByText(expectedName).textContent).toBe(expectedName);
  });

  it("restores the saved version's item selection and PDF appearance", async () => {
    const onConfirm = vi.fn().mockResolvedValue(true);
    const selection = {
      appearance: { background: "sand" as const },
      paperIds: [],
      certificationIds: [],
      educationIds: [],
      includeAvatar: false,
      positionIds: ["position-1"],
      projectIds: [],
    };
    render(
      <PdfExportOptionsModal
        data={data}
        initialSelection={selection}
        onConfirm={onConfirm}
        onOpenChange={vi.fn()}
        open
      />,
    );
    expect(screen.getByRole("checkbox", { name: "Private launch" })).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "profile_form_export_pdf_options_profile_image" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: "profile_form_export_pdf_background_sand" }),
    ).toBeChecked();
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "profile_form_export_pdf_options_action" }),
    );
    expect(onConfirm).toHaveBeenCalledWith(selection);
  });

  it("checks all available items and submits only the selected items", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(true);
    const onOpenChange = vi.fn();

    render(
      <PdfExportOptionsModal data={data} onConfirm={onConfirm} onOpenChange={onOpenChange} open />,
    );

    expect(
      screen.getByRole("checkbox", { name: "profile_form_export_pdf_options_profile_image" }),
    ).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Analytical Engines · Engineer" })).toBeChecked();
    const project = screen.getByRole("checkbox", { name: "Private launch" });
    expect(project).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "profile_form_export_pdf_background_white" }),
    ).toBeChecked();
    await user.click(project);
    screen.getByRole("radio", { name: "profile_form_export_pdf_background_white" }).focus();
    await user.keyboard("{ArrowRight}");
    const sand = screen.getByRole("radio", { name: "profile_form_export_pdf_background_sand" });
    expect(sand).toHaveFocus();
    expect(sand).toBeChecked();
    await user.click(
      screen.getByRole("button", { name: "profile_form_export_pdf_options_action" }),
    );

    await waitFor(() => expect(onConfirm).toHaveBeenCalledOnce());
    expect(onConfirm).toHaveBeenCalledWith({
      appearance: { background: "sand" },
      paperIds: [],
      certificationIds: [],
      educationIds: [],
      includeAvatar: true,
      positionIds: ["position-1"],
      projectIds: [],
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("locks the submitted options while exporting and allows changes after a failed export", async () => {
    const user = userEvent.setup();
    let finishExport: ((success: boolean) => void) | undefined;
    const pendingExport = new Promise<boolean>((resolve) => {
      finishExport = resolve;
    });
    const onConfirm = vi
      .fn()
      .mockImplementationOnce(() => pendingExport)
      .mockResolvedValue(true);
    const onOpenChange = vi.fn();
    render(
      <PdfExportOptionsModal data={data} onConfirm={onConfirm} onOpenChange={onOpenChange} open />,
    );
    const download = screen.getByRole("button", { name: "profile_form_export_pdf_options_action" });
    const sand = screen.getByRole("radio", { name: "profile_form_export_pdf_background_sand" });
    const project = screen.getByRole("checkbox", { name: "Private launch" });

    await user.click(download);
    for (const control of [...screen.getAllByRole("radio"), ...screen.getAllByRole("checkbox")]) {
      expect(control).toHaveAttribute("aria-disabled", "true");
    }
    await user.click(sand);
    await user.click(project);
    await user.keyboard("{Escape}");
    expect(sand).not.toBeChecked();
    expect(project).toBeChecked();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalled();

    await act(async () => finishExport?.(false));
    expect(sand).not.toHaveAttribute("aria-disabled", "true");
    expect(project).not.toHaveAttribute("aria-disabled", "true");
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(sand);
    await user.click(project);
    await user.click(download);
    expect(onConfirm).toHaveBeenLastCalledWith({
      appearance: { background: "sand" },
      paperIds: [],
      certificationIds: [],
      educationIds: [],
      includeAvatar: true,
      positionIds: ["position-1"],
      projectIds: [],
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
