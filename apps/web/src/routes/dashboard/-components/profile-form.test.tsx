import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ProfileForm } from "./profile-form";
import { setLocale } from "~/paraglide/runtime";

vi.mock("./avatar-crop-dialog", () => ({
  AvatarCropDialog: ({
    file,
    onCancel,
    onSave,
    open,
  }: {
    file: File | null;
    onCancel: () => void;
    onSave: (file: File) => Promise<boolean>;
    open: boolean;
  }) =>
    open && file ? (
      <button
        onClick={() => {
          void onSave(new File([file], "processed-avatar.webp", { type: "image/webp" })).then(
            (succeeded) => {
              if (succeeded) onCancel();
            },
          );
        }}
        type="button"
      >
        finishCrop
      </button>
    ) : null,
}));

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
          .replace(/^profile_form_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

beforeEach(() => {
  setLocale("en", { reload: false });
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:avatar"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
});

it("uses one searchable skill control with the parent field identity", () => {
  const { container } = render(
    <ProfileForm
      initial={{
        displayName: "Alex",
      }}
      onSave={vi.fn()}
    />,
  );

  const input = screen.getByRole("combobox", { name: "skills" });

  expect(input).toHaveAttribute("id", "skills");
  expect(input).toHaveAttribute("placeholder", "skillsPlaceholder");
  expectNoDuplicateIds(container);
});

it("keeps publication and username controls out of profile editing", () => {
  render(<ProfileForm initial={{ displayName: "Alex" }} onSave={vi.fn()} />);

  expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox", { name: "username" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "displayName" })).toBeInTheDocument();
});

it("uploads a supported avatar and lets the user remove it", async () => {
  const user = userEvent.setup();
  const onAvatarChange = vi.fn().mockResolvedValue(true);
  const onAvatarRemove = vi.fn().mockResolvedValue(true);

  const { container } = render(
    <ProfileForm
      avatarFallback="Alex"
      avatarUrl="https://example.com/avatar.png"
      initial={{ displayName: "Alex" }}
      onAvatarChange={onAvatarChange}
      onAvatarRemove={onAvatarRemove}
      onSave={vi.fn()}
    />,
  );

  const file = new File([new Uint8Array([0x89, 0x50])], "next.png", { type: "image/png" });
  const fileInput = container.querySelector<HTMLInputElement>("[data-avatar-file-input]");
  expect(fileInput).not.toBeNull();
  await user.upload(fileInput as HTMLInputElement, file);
  await user.click(await screen.findByRole("button", { name: "finishCrop" }));
  await waitFor(() => expect(onAvatarChange).toHaveBeenCalledOnce());
  expect(onAvatarChange.mock.calls[0]?.[0]).toMatchObject({
    name: "processed-avatar.webp",
    type: "image/webp",
  });

  await user.click(screen.getByRole("button", { name: "avatarRemove" }));
  await waitFor(() => expect(onAvatarRemove).toHaveBeenCalledOnce());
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
  const initialRows = document.querySelectorAll("[data-profile-link-row]");
  expect(initialRows).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "accessibilityDragToReorder" })).toHaveLength(2);
  expect(initialRows[0]?.closest("[data-sortable-row]")).toHaveClass(
    "h-[calc(var(--dimension-16)+var(--dimension-8))]",
    "sm:h-dimension-16",
    "rounded-container",
    "border-border",
    "[@media(hover:hover)]:hover:bg-background-neutral-weak-hover",
  );
  await user.click(addLink);
  const linkDialog = screen.getByRole("dialog", { name: "addLinkTitle" });
  expect(linkDialog).toBeInTheDocument();
  expect(linkDialog).toHaveClass("border-stroke-control");
  expect(linkDialog.querySelector("[data-dialog-header]")).toHaveClass(
    "px-dimension-5",
    "pt-dimension-5",
  );
  expect(linkDialog.querySelector("[data-dialog-body]")).toHaveClass("p-dimension-5");
  expect(linkDialog.querySelector("[data-dialog-footer]")).toHaveClass(
    "bg-surface-subtle",
    "px-dimension-5",
    "py-dimension-4",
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
  await user.click(await screen.findByRole("option", { name: "JavaScript" }));
  await user.type(screen.getByRole("combobox", { name: "skills" }), "Mentoring{Enter}");
  await user.click(screen.getByRole("button", { name: "saveProfile" }));

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith({
      bio: null,
      displayName: "Alex",
      headline: null,
      links: [],
      location: null,
      skills: ["preset:javascript", "Mentoring"],
      website: null,
    }),
  );
});

it("offers broad localized skill presets", async () => {
  setLocale("ko", { reload: false });
  const user = userEvent.setup();

  render(<ProfileForm initial={{ displayName: "Alex" }} onSave={vi.fn()} />);
  await user.click(screen.getByRole("combobox", { name: "skills" }));

  expect(await screen.findByRole("option", { name: "프로젝트 관리" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "고객 응대" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "시각 디자인" })).toBeInTheDocument();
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
