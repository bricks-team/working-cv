import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  it("separates profile and theme settings and saves presets or custom colors", async () => {
    const user = userEvent.setup();
    const onAppearanceChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        appearance={{ backgroundColor: "#FFFFFF" }}
        onAppearanceChange={onAppearanceChange}
        username="alex"
        visibility="private"
      />,
    );

    expect(screen.getByRole("tab", { name: "profileSettings" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("tab", { name: "themeSettings" }));
    expect(screen.getByRole("figure", { name: "themePreview" })).toBeVisible();

    await user.click(screen.getByRole("radio", { name: "themePresetSand" }));
    await waitFor(() =>
      expect(onAppearanceChange).toHaveBeenLastCalledWith({ backgroundColor: "#FFF8ED" }),
    );

    fireEvent.change(screen.getByLabelText("themeCustomColor"), {
      target: { value: "#123456" },
    });
    await waitFor(() =>
      expect(onAppearanceChange).toHaveBeenLastCalledWith({ backgroundColor: "#123456" }),
    );
    expect(screen.getByText("#123456")).toBeVisible();
  });

  it("restores the previous appearance when saving fails", async () => {
    const user = userEvent.setup();
    const onAppearanceChange = vi.fn().mockResolvedValue(false);

    render(
      <ProfileSettingsForm
        appearance={{ backgroundColor: "#FFFFFF" }}
        onAppearanceChange={onAppearanceChange}
        username="alex"
        visibility="private"
      />,
    );

    await user.click(screen.getByRole("tab", { name: "themeSettings" }));
    await user.click(screen.getByRole("radio", { name: "themePresetMist" }));
    await waitFor(() => expect(onAppearanceChange).toHaveBeenCalled());
    expect(screen.getByRole("radio", { name: "themePresetWhite" })).toBeChecked();
  });

  it("updates the saved language preference", async () => {
    const user = userEvent.setup();
    const onPreferredLocaleChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        onPreferredLocaleChange={onPreferredLocaleChange}
        preferredLocale="auto"
        username="alex"
        visibility="private"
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

  it("renders visibility and username controls", () => {
    render(
      <ProfileSettingsForm
        onExportPdf={vi.fn()}
        onUsernameChange={vi.fn()}
        onVisibilityChange={vi.fn()}
        username="alex"
        visibility="public"
      />,
    );

    expect(screen.getByRole("combobox", { name: "visibility" })).toHaveAccessibleDescription(
      "visibilityPublicDescription",
    );
    expect(screen.getByRole("combobox", { name: "visibility" })).toHaveTextContent(
      "visibilityPublic",
    );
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

  it("allows Explore visibility only for a fully public CV", async () => {
    const user = userEvent.setup();
    const onDiscoverabilityChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        discoverable={false}
        onDiscoverabilityChange={onDiscoverabilityChange}
        username="alex"
        visibility="public"
      />,
    );

    const discoverability = screen.getByRole("switch", { name: "exploreVisibility" });
    expect(discoverability).toBeEnabled();
    await user.click(discoverability);
    await waitFor(() => expect(onDiscoverabilityChange).toHaveBeenCalledWith(true));
    expect(discoverability).toBeChecked();
    expect(screen.getByRole("combobox", { name: "visibility" })).toHaveTextContent(
      "visibilityPublic",
    );
  });

  it("rolls Explore visibility back when the update fails", async () => {
    const user = userEvent.setup();
    const onDiscoverabilityChange = vi.fn().mockResolvedValue(false);

    render(
      <ProfileSettingsForm
        discoverable={false}
        onDiscoverabilityChange={onDiscoverabilityChange}
        username="alex"
        visibility="public"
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
        onUsernameChange={vi.fn()}
        username="alex"
        visibility="private"
      />,
    );

    expect(screen.getByRole("combobox", { name: "visibility" })).toHaveTextContent(
      "visibilityPrivate",
    );
    expect(screen.getByText("publicUrlUnpublished")).toBeInTheDocument();
    expect(screen.getByText("exploreVisibilityDisabledDescription")).toBeInTheDocument();
    const exportButton = screen.getByRole("button", { name: "exportPdfAction" });
    await user.hover(exportButton);
    expect(onExportPdfIntent).toHaveBeenCalled();
    await user.click(exportButton);
    expect(onExportPdf).toHaveBeenCalledOnce();
  });

  it("keeps the chosen visibility once the callback succeeds", async () => {
    const user = userEvent.setup();
    const onVisibilityChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        onUsernameChange={vi.fn()}
        onVisibilityChange={onVisibilityChange}
        username="alex"
        visibility="public"
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "visibility" }));
    await user.click(await screen.findByRole("option", { name: "visibilityPrivate" }));

    await waitFor(() => expect(onVisibilityChange).toHaveBeenCalledWith("private"));
    expect(screen.getByRole("combobox", { name: "visibility" })).toHaveTextContent(
      "visibilityPrivate",
    );
  });

  it("rolls visibility back when the callback fails", async () => {
    const user = userEvent.setup();
    const onVisibilityChange = vi.fn().mockResolvedValue(false);

    render(
      <ProfileSettingsForm
        onUsernameChange={vi.fn()}
        onVisibilityChange={onVisibilityChange}
        username="alex"
        visibility="private"
      />,
    );

    const visibility = screen.getByRole("combobox", { name: "visibility" });
    await user.click(visibility);
    await user.click(await screen.findByRole("option", { name: "visibilityPublic" }));

    await waitFor(() => expect(onVisibilityChange).toHaveBeenCalledWith("public"));
    expect(visibility).toHaveTextContent("visibilityPrivate");
  });

  it("restores the original username when saving fails", async () => {
    const user = userEvent.setup();
    const onUsernameChange = vi.fn().mockResolvedValue(false);

    render(
      <ProfileSettingsForm
        onUsernameChange={onUsernameChange}
        username="alex"
        visibility="private"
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
      <ProfileSettingsForm onExportData={onExportData} username="alex" visibility="private" />,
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
        username="alex"
        visibility="private"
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
    render(<ProfileSettingsForm username="alex" visibility="private" />);

    expect(screen.getByRole("button", { name: "deleteAccountAction" })).toBeDisabled();
  });
});

describe("ProfileSettingsForm share link", () => {
  it("keeps Explore off and disabled once the CV is only reachable by link", async () => {
    const user = userEvent.setup();
    const onVisibilityChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        discoverable
        onDiscoverabilityChange={vi.fn()}
        onVisibilityChange={onVisibilityChange}
        username="alex"
        visibility="public"
      />,
    );

    const explore = screen.getByRole("switch", { name: "exploreVisibility" });
    expect(explore).toBeChecked();

    await user.click(screen.getByRole("combobox", { name: "visibility" }));
    await user.click(await screen.findByRole("option", { name: "visibilityUnlisted" }));

    await waitFor(() => expect(explore).not.toBeChecked());
    expect(onVisibilityChange).toHaveBeenCalledWith("unlisted");
    expect(explore).toHaveAttribute("aria-disabled", "true");
  });

  it("renders the share link the server reports, without a reload", async () => {
    const user = userEvent.setup();
    const onRotateShareToken = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <ProfileSettingsForm
        onRotateShareToken={onRotateShareToken}
        shareToken={"a".repeat(22)}
        username="alex"
        visibility="unlisted"
      />,
    );

    const link = screen.getByRole("textbox", { name: "shareLink" });
    expect(link).toHaveValue(`${window.location.origin}/s/${"a".repeat(22)}`);

    await user.click(screen.getByRole("button", { name: "shareLinkRotate" }));
    await waitFor(() => expect(onRotateShareToken).toHaveBeenCalled());

    rerender(
      <ProfileSettingsForm
        onRotateShareToken={onRotateShareToken}
        shareToken={"b".repeat(22)}
        username="alex"
        visibility="unlisted"
      />,
    );

    expect(screen.getByRole("textbox", { name: "shareLink" })).toHaveValue(
      `${window.location.origin}/s/${"b".repeat(22)}`,
    );
  });

  it("shows the share link minted when publishing, without a reload", () => {
    const { rerender } = render(<ProfileSettingsForm username="alex" visibility="unlisted" />);

    expect(screen.getByRole("textbox", { name: "shareLink" })).toHaveValue("shareLinkUnavailable");

    rerender(
      <ProfileSettingsForm shareToken={"c".repeat(22)} username="alex" visibility="unlisted" />,
    );

    expect(screen.getByRole("textbox", { name: "shareLink" })).toHaveValue(
      `${window.location.origin}/s/${"c".repeat(22)}`,
    );
  });

  it("offers no share link while the CV is private", () => {
    render(<ProfileSettingsForm username="alex" visibility="private" />);

    expect(screen.getByRole("textbox", { name: "shareLink" })).toHaveValue("shareLinkUnavailable");
    expect(screen.getByRole("button", { name: "shareLinkRotate" })).toBeDisabled();
  });
});
