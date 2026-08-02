import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ProfileForm } from "../profile-form";

function expectNoDuplicateIds(container: HTMLElement) {
  const ids = Array.from(container.querySelectorAll<HTMLElement>("[id]"), (element) => element.id);
  expect(ids).toHaveLength(new Set(ids).size);
}

const profileFormMessages = {
  addLink: "addLink",
  addLinkTitle: "addLinkTitle",
  bio: "bio",
  bioPlaceholder: "bioPlaceholder",
  cancel: "cancel",
  displayName: "displayName",
  displayNamePlaceholder: "displayNamePlaceholder",
  editLink: "editLink",
  editLinkTitle: "editLinkTitle",
  headline: "headline",
  headlinePlaceholder: "headlinePlaceholder",
  labelPlaceholder: "labelPlaceholder",
  linkDialogDescription: "linkDialogDescription",
  linkLabel: "linkLabel",
  linkUrl: "linkUrl",
  links: "links",
  location: "location",
  locationPlaceholder: "locationPlaceholder",
  publicUrl: "publicUrl",
  publicVisibility: "publicVisibility",
  publicVisibilityDescription: "publicVisibilityDescription",
  remove: "remove",
  saveLink: "saveLink",
  saveProfile: "saveProfile",
  saveUsername: "saveUsername",
  username: "username",
  skillCandidates: ["Facilitation", "TypeScript", "Systems thinking"],
  skills: "skills",
  skillsPlaceholder: "skillsPlaceholder",
  urlPlaceholder: "urlPlaceholder",
  website: "website",
  websitePlaceholder: "websitePlaceholder",
};

vi.mock("~/lib/i18n", () => ({
  useTranslations: () => {
    const t = (key: keyof typeof profileFormMessages) => {
      const value = profileFormMessages[key];
      return typeof value === "string" ? value : key;
    };
    t.raw = (key: keyof typeof profileFormMessages) => profileFormMessages[key];
    return t;
  },
}));

it("keeps the skill picker candidate select labeled by the parent field without duplicate ids", () => {
  const { container } = render(
    <ProfileForm
      initial={{
        displayName: "Alex",
      }}
      onSave={vi.fn()}
    />,
  );

  const candidateSelect = screen.getByRole("combobox", { name: "skills" });
  const customInput = screen.getByPlaceholderText("skillsPlaceholder");

  expect(candidateSelect).toHaveAttribute("id", "skills");
  expect(customInput).toHaveAttribute("id");
  expect(customInput).not.toHaveAttribute("id", "skills");
  expectNoDuplicateIds(container);
});

it("places public CV visibility in the profile settings form", () => {
  render(<ProfileForm initial={{ displayName: "Alex" }} onSave={vi.fn()} />);

  expect(screen.getByRole("switch", { name: "publicVisibility" })).toBeInTheDocument();
  expect(screen.getByText("publicVisibilityDescription")).toBeInTheDocument();
  expect(screen.getByText("publicUrl")).toBeInTheDocument();
});

it("uses one modal draft flow to add, cancel, edit, remove, and submit profile links", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);

  render(
    <ProfileForm
      initial={{
        displayName: "Alex",
        links: [
          { label: "Personal", url: "https://example.com" },
          { label: "Archive", url: "https://archive.example.com" },
        ],
      }}
      onSave={onSave}
    />,
  );

  const addLink = screen.getByRole("button", { name: "addLink" });
  await user.click(addLink);
  const linkDialog = screen.getByRole("dialog", { name: "addLinkTitle" });
  expect(linkDialog).toBeInTheDocument();
  expect(linkDialog.querySelector("[data-dialog-body]")).toHaveClass("p-5");
  expect(linkDialog.querySelector("[data-dialog-footer]")).toHaveClass(
    "bg-surface-subtle",
    "px-5",
    "py-4",
  );
  await user.type(screen.getByRole("textbox", { name: "linkLabel" }), "Discarded");
  await user.click(screen.getByRole("button", { name: "cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(addLink).toHaveFocus();
  expect(screen.queryByText("Discarded")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "addLink" }));
  await user.type(screen.getByRole("textbox", { name: "linkLabel" }), "GitHub");
  await user.type(screen.getByRole("textbox", { name: "linkUrl" }), "https://github.com/alex");
  await user.click(screen.getByRole("button", { name: "saveLink" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("GitHub")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "editLink GitHub" }));
  expect(screen.getByRole("dialog", { name: "editLinkTitle" })).toBeInTheDocument();
  const label = screen.getByRole("textbox", { name: "linkLabel" });
  expect(label).toHaveValue("GitHub");
  await user.clear(label);
  await user.type(label, "Portfolio");
  await user.click(screen.getByRole("button", { name: "saveLink" }));
  expect(screen.getByText("Portfolio")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "remove Personal" }));
  await user.click(screen.getByRole("button", { name: "saveProfile" }));

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith({
      bio: null,
      displayName: "Alex",
      headline: null,
      links: [
        { label: "Archive", url: "https://archive.example.com" },
        { label: "Portfolio", url: "https://github.com/alex" },
      ],
      location: null,
      skills: [],
      website: null,
    }),
  );
});

it("saves selected candidate and custom skills without changing profile serialization", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);

  render(
    <ProfileForm
      initial={{
        displayName: "Alex",
      }}
      onSave={onSave}
    />,
  );

  await user.click(screen.getByRole("combobox", { name: "skills" }));
  await user.click(await screen.findByRole("option", { name: "Facilitation" }));
  await user.type(screen.getByRole("textbox", { name: "skills" }), "Mentoring{Enter}");
  await user.click(screen.getByRole("button", { name: "saveProfile" }));

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith({
      bio: null,
      displayName: "Alex",
      headline: null,
      links: [],
      location: null,
      skills: ["Facilitation", "Mentoring"],
      website: null,
    }),
  );
});

it("marks the form busy and freezes draft actions while saving", async () => {
  const user = userEvent.setup();
  let resolveSave!: () => void;
  const onSave = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        resolveSave = resolve;
      }),
  );

  render(<ProfileForm initial={{ displayName: "Alex" }} onSave={onSave} />);

  await user.click(screen.getByRole("button", { name: "saveProfile" }));

  const submit = screen.getByRole("button", { name: "saveProfile" });
  expect(submit.closest("form")).toHaveAttribute("aria-busy", "true");
  expect(screen.getByRole("button", { name: "addLink" })).toBeDisabled();

  resolveSave();
  await waitFor(() => expect(submit.closest("form")).not.toHaveAttribute("aria-busy"));
});
