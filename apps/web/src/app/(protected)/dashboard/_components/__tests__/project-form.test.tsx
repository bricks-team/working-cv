import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProjectForm } from "../project-form";

function expectNoDuplicateIds(container: HTMLElement) {
  const ids = Array.from(container.querySelectorAll<HTMLElement>("[id]"), (element) => element.id);
  expect(ids).toHaveLength(new Set(ids).size);
}

const projectFormMessages = {
  addProject: "addProject",
  cancel: "cancel",
  description: "description",
  descriptionPlaceholder: "descriptionPlaceholder",
  kind: "kind",
  kindPlaceholder: "kindPlaceholder",
  period: "period",
  periodPlaceholder: "periodPlaceholder",
  tagCandidates: ["Roadmap", "A11y QA", "React"],
  tags: "tags",
  tagsPlaceholder: "tagsPlaceholder",
  title: "title",
  titlePlaceholder: "titlePlaceholder",
  updateProject: "updateProject",
  url: "url",
  urlPlaceholder: "urlPlaceholder",
};

vi.mock("~/lib/i18n", () => ({
  useTranslations: () => {
    const t = (key: keyof typeof projectFormMessages) => {
      const value = projectFormMessages[key];
      return typeof value === "string" ? value : key;
    };
    t.raw = (key: keyof typeof projectFormMessages) => projectFormMessages[key];
    return t;
  },
}));

describe("ProjectForm", () => {
  it("keeps the tag picker candidate select labeled by the parent field without duplicate ids", () => {
    const { container } = render(<ProjectForm onSave={vi.fn()} />);

    const candidateSelect = screen.getByRole("combobox", { name: "tags" });
    const customInput = screen.getByPlaceholderText("tagsPlaceholder");

    expect(candidateSelect).toHaveAttribute("id", "tags");
    expect(customInput).toHaveAttribute("id");
    expect(customInput).not.toHaveAttribute("id", "tags");
    expectNoDuplicateIds(container);
  });

  it("saves selected candidate and custom tags, then clears them after create save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(<ProjectForm onSave={onSave} />);

    await user.type(screen.getByRole("textbox", { name: "title" }), "Public roadmap");
    await user.click(screen.getByRole("combobox", { name: "tags" }));
    await user.click(await screen.findByRole("option", { name: "Roadmap" }));
    await user.type(screen.getByRole("textbox", { name: "tags" }), "Stakeholder review{Enter}");
    await user.click(screen.getByRole("button", { name: "addProject" }));

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        description: null,
        kind: null,
        period: null,
        tags: ["Roadmap", "Stakeholder review"],
        title: "Public roadmap",
        url: null,
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Remove Roadmap" })).not.toBeInTheDocument(),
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
        }}
        mode="edit"
        onSave={onSave}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "tags" }));
    await user.click(await screen.findByRole("option", { name: "A11y QA" }));
    await user.click(screen.getByRole("button", { name: "updateProject" }));

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        description: null,
        kind: null,
        period: null,
        tags: ["Existing", "A11y QA"],
        title: "Existing project",
        url: null,
      }),
    );
    expect(screen.getByRole("button", { name: "Remove Existing" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove A11y QA" })).toBeInTheDocument();
  });
});
