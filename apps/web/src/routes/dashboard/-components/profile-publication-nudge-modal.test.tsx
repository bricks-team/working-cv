import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ProfilePublicationNudgeModal } from "./profile-publication-nudge-modal";

vi.mock("~/paraglide/messages", () => ({
  m: {
    dashboard_publication_nudge_close: () => "Close publication notice",
    dashboard_publication_nudge_description: () => "Publish your CV from Profile settings.",
    dashboard_publication_nudge_go_to_settings: () => "Go to Profile settings",
    dashboard_publication_nudge_later: () => "Not now",
    dashboard_publication_nudge_settings_path: () =>
      "Open Profile settings from the dashboard account menu.",
    dashboard_publication_nudge_title: () => "Your CV is still private",
  },
}));

it("offers a direct path to profile settings", async () => {
  const user = userEvent.setup();
  const onGoToSettings = vi.fn();
  const onOpenChange = vi.fn();

  render(
    <ProfilePublicationNudgeModal
      onGoToSettings={onGoToSettings}
      onOpenChange={onOpenChange}
      open
    />,
  );

  expect(screen.getByRole("dialog", { name: "Your CV is still private" })).toHaveTextContent(
    "Open Profile settings from the dashboard account menu.",
  );
  await user.click(screen.getByRole("button", { name: "Go to Profile settings" }));

  expect(onGoToSettings).toHaveBeenCalledOnce();
  expect(onOpenChange).not.toHaveBeenCalled();
});

it("can be dismissed until the user is ready", async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();

  render(
    <ProfilePublicationNudgeModal onGoToSettings={vi.fn()} onOpenChange={onOpenChange} open />,
  );

  await user.click(screen.getByRole("button", { name: "Not now" }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
