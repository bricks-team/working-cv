import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProjectForm } from "./project-form";

function expectNoDuplicateIds(container: HTMLElement) {
  const ids = Array.from(container.querySelectorAll<HTMLElement>("[id]"), (element) => element.id);
  expect(ids).toHaveLength(new Set(ids).size);
}

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^project_form_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

describe("ProjectForm", () => {
  it("uses one searchable tag control with the parent field identity", () => {
    const { container } = render(<ProjectForm onSave={vi.fn()} />);

    const input = screen.getByRole("combobox", { name: "tags" });

    expect(screen.getByRole("checkbox", { name: "itemVisibilityShowInCv" })).toBeChecked();
    expect(input).toHaveAttribute("id", "tags");
    expect(input).toHaveAttribute("placeholder", "tagsPlaceholder");
    expectNoDuplicateIds(container);
  });

  it("saves selected candidate and custom tags, then clears them after create save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(<ProjectForm onSave={onSave} />);

    await user.type(screen.getByRole("textbox", { name: "title" }), "Public roadmap");
    await user.click(screen.getByRole("combobox", { name: "tags" }));
    await user.click(await screen.findByRole("option", { name: "React" }));
    await user.type(screen.getByRole("combobox", { name: "tags" }), "Stakeholder review{Enter}");
    await user.click(screen.getByRole("button", { name: "addProject" }));

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        description: null,
        endDate: null,
        images: [],
        kind: null,
        showInCv: true,
        startDate: null,
        tags: ["React", "Stakeholder review"],
        title: "Public roadmap",
        url: null,
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Remove React" })).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: "Remove Stakeholder review" }),
    ).not.toBeInTheDocument();
  });

  it("keeps selected tags visible after edit save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(
      <ProjectForm
        initial={{
          id: "project-1",
          tags: ["Existing"],
          title: "Existing project",
          showInCv: true,
        }}
        mode="edit"
        onSave={onSave}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "tags" }));
    await user.click(await screen.findByRole("option", { name: "TypeScript" }));
    await user.click(screen.getByRole("button", { name: "updateProject" }));

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        description: null,
        endDate: null,
        images: [],
        kind: null,
        showInCv: true,
        startDate: null,
        tags: ["Existing", "TypeScript"],
        title: "Existing project",
        url: null,
      }),
    );
    expect(screen.getByRole("button", { name: "Remove Existing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove TypeScript" })).toBeInTheDocument();
  });

  it("uses structured project months and submits the selected range", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(
      <ProjectForm
        initial={{
          endDate: "2024-06",
          id: "project-1",
          showInCv: true,
          startDate: "2024-01",
          title: "Timeline",
        }}
        mode="edit"
        onSave={onSave}
      />,
    );

    expect(screen.getByRole("button", { name: "startDate 2024-01" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "endDate 2024-06" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "startDate 2024-01" }));
    await user.click(await screen.findByRole("option", { name: /July 2024/i }));
    await user.click(screen.getByRole("button", { name: "updateProject" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ endDate: "2024-06", startDate: "2024-07" }),
    );
  });
});
