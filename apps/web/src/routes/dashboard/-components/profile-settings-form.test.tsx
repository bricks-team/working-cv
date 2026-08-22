import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProfileSettingsForm } from "./profile-settings-form";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^profile_form_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

vi.mock("./resume-file-import", () => ({
  ResumeFileImport: () => <div>Resume import</div>,
}));

vi.mock("./github-project-import", () => ({
  GitHubProjectImport: () => <div>GitHub import</div>,
}));

describe("ProfileSettingsForm", () => {
  it("updates the saved language preference", async () => {
    const user = userEvent.setup();
    const onPreferredLocaleChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        onPreferredLocaleChange={onPreferredLocaleChange}
        onPublicationChange={vi.fn()}
        preferredLocale="auto"
        published={false}
        username="alex"
      />,
    );

    const language = screen.getByRole("combobox", { name: "language" });
    expect(language).toHaveAccessibleDescription("languageDescription");
    expect(language).toHaveTextContent("languageAuto");
    await user.click(language);
    await user.click(await screen.findByRole("option", { name: "한국어" }));

    await waitFor(() => expect(onPreferredLocaleChange).toHaveBeenCalledWith("ko"));
    expect(language).toHaveTextContent("한국어");
  });

  it("renders publication and username controls", () => {
    render(
      <ProfileSettingsForm
        onExportPdf={vi.fn()}
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        published
        username="alex"
      />,
    );

    expect(screen.getByRole("switch", { name: "publicVisibility" })).toHaveAccessibleDescription(
      "publicVisibilityDescription",
    );
    expect(screen.getByRole("switch", { name: "publicVisibility" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "exploreVisibility" })).toHaveAccessibleDescription(
      "exploreVisibilityDescription",
    );
    expect(screen.getByRole("switch", { name: "exploreVisibility" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("textbox", { name: "username" })).toHaveValue("alex");
    expect(screen.getByText("publicUrl")).toBeInTheDocument();
    expect(screen.getByText("exploreVisibilityDescription")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "exportPdfAction" })).toBeEnabled();
  });

  it("allows Explore visibility only for a published CV and preserves direct publication", async () => {
    const user = userEvent.setup();
    const onDiscoverabilityChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        discoverable={false}
        onDiscoverabilityChange={onDiscoverabilityChange}
        onPublicationChange={vi.fn()}
        published
        username="alex"
      />,
    );

    const discoverability = screen.getByRole("switch", { name: "exploreVisibility" });
    expect(discoverability).toBeEnabled();
    await user.click(discoverability);
    await waitFor(() => expect(onDiscoverabilityChange).toHaveBeenCalledWith(true));
    expect(discoverability).toBeChecked();
    expect(screen.getByRole("switch", { name: "publicVisibility" })).toBeChecked();
  });

  it("rolls Explore visibility back when the update fails", async () => {
    const user = userEvent.setup();
    const onDiscoverabilityChange = vi.fn().mockResolvedValue(false);

    render(
      <ProfileSettingsForm
        discoverable={false}
        onDiscoverabilityChange={onDiscoverabilityChange}
        onPublicationChange={vi.fn()}
        published
        username="alex"
      />,
    );

    const discoverability = screen.getByRole("switch", { name: "exploreVisibility" });
    await user.click(discoverability);

    await waitFor(() => expect(onDiscoverabilityChange).toHaveBeenCalledWith(true));
    expect(discoverability).not.toBeChecked();
  });

  it("exports an unpublished resume", async () => {
    const user = userEvent.setup();
    const onExportPdf = vi.fn();
    const onExportPdfIntent = vi.fn();

    render(
      <ProfileSettingsForm
        onExportPdf={onExportPdf}
        onExportPdfIntent={onExportPdfIntent}
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        published={false}
        username="alex"
      />,
    );

    expect(screen.getByRole("switch", { name: "publicVisibility" })).not.toBeChecked();
    expect(screen.getByText("publicUrlUnpublished")).toBeInTheDocument();
    expect(screen.getByText("exploreVisibilityDisabledDescription")).toBeInTheDocument();
    const exportButton = screen.getByRole("button", { name: "exportPdfAction" });
    await user.hover(exportButton);
    expect(onExportPdfIntent).toHaveBeenCalled();
    await user.click(exportButton);
    expect(onExportPdf).toHaveBeenCalledOnce();
  });

  it("updates publication state only after the callback succeeds", async () => {
    const user = userEvent.setup();
    const onPublicationChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        onPublicationChange={onPublicationChange}
        onUsernameChange={vi.fn()}
        published
        username="alex"
      />,
    );

    await user.click(screen.getByRole("switch", { name: "publicVisibility" }));

    await waitFor(() => expect(onPublicationChange).toHaveBeenCalledWith(false));
    expect(screen.getByRole("switch", { name: "publicVisibility" })).not.toBeChecked();
  });

  it("rolls publication state back when the callback fails", async () => {
    const user = userEvent.setup();
    const onPublicationChange = vi.fn().mockResolvedValue(false);

    render(
      <ProfileSettingsForm
        onPublicationChange={onPublicationChange}
        onUsernameChange={vi.fn()}
        published={false}
        username="alex"
      />,
    );

    const publication = screen.getByRole("switch", { name: "publicVisibility" });
    await user.click(publication);

    await waitFor(() => expect(onPublicationChange).toHaveBeenCalledWith(true));
    expect(publication).not.toBeChecked();
  });

  it("restores the original username when saving fails", async () => {
    const user = userEvent.setup();
    const onUsernameChange = vi.fn().mockResolvedValue(false);

    render(
      <ProfileSettingsForm
        onPublicationChange={vi.fn()}
        onUsernameChange={onUsernameChange}
        published={false}
        username="alex"
      />,
    );

    const username = screen.getByRole("textbox", { name: "username" });
    await user.clear(username);
    await user.type(username, "new-name");
    await user.click(screen.getByRole("button", { name: "saveUsername" }));

    await waitFor(() => expect(onUsernameChange).toHaveBeenCalledWith("new-name"));
    expect(username).toHaveValue("alex");
  });
  it("downloads a personal data export", async () => {
    const user = userEvent.setup();
    const onExportData = vi.fn().mockResolvedValue(undefined);

    render(
      <ProfileSettingsForm
        onExportData={onExportData}
        onPublicationChange={vi.fn()}
        published={false}
        username="alex"
      />,
    );

    await user.click(screen.getByRole("button", { name: "exportDataAction" }));

    expect(onExportData).toHaveBeenCalledOnce();
  });

  it("deletes the account only after the username is retyped", async () => {
    const user = userEvent.setup();
    const onDeleteAccount = vi.fn().mockResolvedValue(undefined);

    render(
      <ProfileSettingsForm
        onDeleteAccount={onDeleteAccount}
        onPublicationChange={vi.fn()}
        published={false}
        username="alex"
      />,
    );

    await user.click(screen.getByRole("button", { name: "deleteAccountAction" }));

    const confirmButton = await screen.findByRole("button", { name: "accountDeleteConfirm" });
    expect(confirmButton).toBeDisabled();

    const confirmation = await screen.findByRole("textbox", { name: "accountDeleteConfirmLabel" });
    await user.type(confirmation, "alexx");
    expect(confirmButton).toBeDisabled();

    await user.clear(confirmation);
    await user.type(confirmation, "alex");
    await waitFor(() => expect(confirmButton).toBeEnabled());

    await user.click(confirmButton);
    await waitFor(() => expect(onDeleteAccount).toHaveBeenCalledOnce());
  });

  it("keeps account deletion unavailable without a handler", () => {
    render(<ProfileSettingsForm onPublicationChange={vi.fn()} published={false} username="alex" />);

    expect(screen.getByRole("button", { name: "deleteAccountAction" })).toBeDisabled();
  });
});

describe("ProfileSettingsForm share link", () => {
  it("keeps Explore off and disabled while the public address is hidden", async () => {
    const user = userEvent.setup();
    const onPublicUrlChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        discoverable
        onDiscoverabilityChange={vi.fn()}
        onPublicUrlChange={onPublicUrlChange}
        published
        publicUrlEnabled
        username="alex"
      />,
    );

    const explore = screen.getByRole("switch", { name: "exploreVisibility" });
    expect(explore).toBeChecked();

    await user.click(screen.getByRole("switch", { name: "publicUrlVisibility" }));

    await waitFor(() => expect(explore).not.toBeChecked());
    expect(onPublicUrlChange).toHaveBeenCalledWith(false);
    expect(explore).toHaveAttribute("aria-disabled", "true");
  });

  it("shows the rotated share link without a reload", async () => {
    const user = userEvent.setup();
    const onRotateShareToken = vi.fn().mockResolvedValue("b".repeat(22));

    render(
      <ProfileSettingsForm
        onRotateShareToken={onRotateShareToken}
        published
        shareToken={"a".repeat(22)}
        username="alex"
      />,
    );

    const link = screen.getByRole("textbox", { name: "shareLink" });
    expect(link).toHaveValue(`${window.location.origin}/s/${"a".repeat(22)}`);

    await user.click(screen.getByRole("button", { name: "shareLinkRotate" }));

    await waitFor(() => expect(link).toHaveValue(`${window.location.origin}/s/${"b".repeat(22)}`));
  });

  it("offers no share link before the CV is published", () => {
    render(<ProfileSettingsForm published={false} username="alex" />);

    expect(screen.getByRole("textbox", { name: "shareLink" })).toHaveValue("shareLinkUnavailable");
    expect(screen.getByRole("button", { name: "shareLinkRotate" })).toBeDisabled();
  });
});
