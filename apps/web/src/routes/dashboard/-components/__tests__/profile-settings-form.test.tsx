import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProfileSettingsForm } from "../profile-settings-form";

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

describe("ProfileSettingsForm", () => {
  it("renders publication and username controls", () => {
    render(
      <ProfileSettingsForm
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        published
        username="alex"
      />,
    );

    expect(screen.getByRole("switch", { name: "publicVisibility" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "experienceTimeline" })).not.toBeChecked();
    expect(screen.getByRole("textbox", { name: "username" })).toHaveValue("alex");
    expect(screen.getByText("publicUrl")).toBeInTheDocument();
  });

  it("updates the experience timeline only after persistence succeeds", async () => {
    const user = userEvent.setup();
    const onExperienceTimelineChange = vi.fn().mockResolvedValue(true);

    render(
      <ProfileSettingsForm
        onExperienceTimelineChange={onExperienceTimelineChange}
        onPublicationChange={vi.fn()}
        onUsernameChange={vi.fn()}
        username="alex"
      />,
    );

    const timeline = screen.getByRole("switch", { name: "experienceTimeline" });
    await user.click(timeline);

    await waitFor(() => expect(onExperienceTimelineChange).toHaveBeenCalledWith(true));
    expect(timeline).toBeChecked();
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
});
