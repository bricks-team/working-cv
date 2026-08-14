import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authClient } from "~/lib/auth-client";
import { parseLinkedInArchiveFiles } from "~/lib/linkedin-archive";
import { LinkedInProfileImport } from "./linkedin-profile-import";

vi.mock("~/lib/auth-client", () => ({
  authClient: {
    linkSocial: vi.fn(),
    listAccounts: vi.fn(),
  },
}));

vi.mock("~/lib/linkedin-archive", async (importOriginal) => {
  const original = await importOriginal<typeof import("~/lib/linkedin-archive")>();
  return { ...original, parseLinkedInArchiveFiles: vi.fn() };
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

const listAccounts = vi.mocked(authClient.listAccounts);
const linkSocial = vi.mocked(authClient.linkSocial);
const parseArchive = vi.mocked(parseLinkedInArchiveFiles);

describe("LinkedInProfileImport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows archive import immediately for a LinkedIn sign-in account", async () => {
    listAccounts.mockResolvedValue({
      data: [{ providerId: "linkedin" }],
      error: null,
    } as Awaited<ReturnType<typeof authClient.listAccounts>>);

    render(<LinkedInProfileImport onImport={vi.fn()} />);

    expect(
      await screen.findByRole("button", { name: "profile_form_linkedin_import_action" }),
    ).toBeEnabled();
    expect(screen.getByText("profile_form_linkedin_connected")).toBeInTheDocument();
  });

  it("starts explicit LinkedIn linking for another sign-in provider", async () => {
    const user = userEvent.setup();
    listAccounts.mockResolvedValue({
      data: [{ providerId: "google" }],
      error: null,
    } as Awaited<ReturnType<typeof authClient.listAccounts>>);
    linkSocial.mockResolvedValue({ data: null, error: null } as Awaited<
      ReturnType<typeof authClient.linkSocial>
    >);

    render(<LinkedInProfileImport onImport={vi.fn()} />);
    await user.click(
      await screen.findByRole("button", { name: "profile_form_linkedin_connect_action" }),
    );

    expect(linkSocial).toHaveBeenCalledWith({
      callbackURL: `${window.location.origin}/dashboard?section=settings`,
      errorCallbackURL: `${window.location.origin}/dashboard?section=settings`,
      provider: "linkedin",
    });
  });

  it("reviews selected archive data and imports the confirmed employment type", async () => {
    const user = userEvent.setup();
    const onImport = vi.fn().mockResolvedValue(true);
    listAccounts.mockResolvedValue({
      data: [{ providerId: "linkedin" }],
      error: null,
    } as Awaited<ReturnType<typeof authClient.listAccounts>>);
    parseArchive.mockResolvedValue({
      certifications: [],
      educations: [],
      positions: [
        {
          company: "Acme",
          description: null,
          employmentType: "full-time",
          endDate: null,
          location: "Seoul",
          role: "Engineer",
          startDate: "2024-01",
        },
      ],
      profile: null,
      projects: [],
      warnings: { defaultedEmploymentTypes: 1, skippedRows: 0 },
    });

    render(<LinkedInProfileImport onImport={onImport} />);
    const fileInput = screen.getByLabelText("profile_form_linkedin_file_input");
    await user.upload(fileInput, new File(["archive"], "Basic_LinkedInDataExport.zip"));

    expect(await screen.findByText("profile_form_linkedin_review_title")).toBeInTheDocument();
    expect(screen.getByText("profile_form_linkedin_employment_type_warning:1")).toBeInTheDocument();
    const employmentType = screen.getByRole("combobox", {
      name: "position_form_employment_type",
    });
    await user.click(employmentType);
    await user.click(await screen.findByRole("option", { name: "employment_type_internship" }));
    await user.click(screen.getByRole("button", { name: "profile_form_linkedin_import_confirm" }));

    await waitFor(() =>
      expect(onImport).toHaveBeenCalledWith(
        expect.objectContaining({
          positions: [expect.objectContaining({ employmentType: "internship" })],
        }),
      ),
    );
  });
});
