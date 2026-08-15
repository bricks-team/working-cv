import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ExperienceTimelineSetting } from "./experience-timeline-setting";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () => String(key),
    },
  ),
}));

describe("ExperienceTimelineSetting", () => {
  it("updates visibility after persistence succeeds and previews current experience", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn().mockResolvedValue(true);
    render(
      <ExperienceTimelineSetting
        onChange={onChange}
        positions={[
          {
            company: "Analytical Engines",
            endDate: "2025-06",
            employmentType: "full-time",
            id: "position-1",
            role: "Engineer",
            showInCv: true,
            startDate: "2024-01",
          },
        ]}
        visible={false}
      />,
    );

    const visibility = screen.getByRole("switch", {
      name: "profile_form_experience_timeline",
    });
    await user.click(visibility);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(true));
    expect(visibility).toBeChecked();

    await user.click(
      screen.getByRole("button", { name: "profile_form_experience_timeline_preview" }),
    );
    expect(await screen.findByRole("dialog")).toHaveAccessibleName(
      "profile_form_experience_timeline_preview_title",
    );
    expect(screen.getByText("Analytical Engines")).toBeVisible();
  });

  it("keeps the current state when persistence fails", async () => {
    const user = userEvent.setup();
    render(
      <ExperienceTimelineSetting
        onChange={vi.fn().mockResolvedValue(false)}
        positions={[]}
        visible
      />,
    );

    const visibility = screen.getByRole("switch", {
      name: "profile_form_experience_timeline",
    });
    await user.click(visibility);
    await waitFor(() => expect(visibility).toBeChecked());
  });
});
