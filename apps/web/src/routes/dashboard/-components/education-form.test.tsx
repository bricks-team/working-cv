import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { EditorDraftProvider } from "./editor-draft";
import { EducationForm } from "./education-form";

const router = vi.hoisted(() => ({
  blocker: null as null | { shouldBlockFn: () => boolean; enableBeforeUnload: () => boolean },
}));
vi.mock("@tanstack/react-router", () => ({
  useBlocker: (options: typeof router.blocker) => {
    router.blocker = options;
  },
}));

vi.mock("~/hooks/use-school-search", () => ({
  useSchoolSearch: (search: string) => ({
    isSearching: false,
    schools: search.startsWith("서울")
      ? [
          {
            englishName: "Seoul National University",
            id: "seoul-national-university",
            localName: "서울대학교",
            name: "서울대학교",
            websiteUrl: "https://www.snu.ac.kr/",
          },
        ]
      : [],
  }),
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^education_form_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

it("requires an institution and submits normalized education data", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(
    <EditorDraftProvider owner="education-test">
      <EducationForm onSave={onSave} />
    </EditorDraftProvider>,
  );

  expect(screen.getByRole("checkbox", { name: "itemVisibilityShowInCv" })).toBeChecked();

  const institution = screen.getByRole("combobox", { name: "institution" });
  await user.click(screen.getByRole("button", { name: "add" }));
  expect(onSave).not.toHaveBeenCalled();

  await user.type(institution, "Design University");
  await user.type(screen.getByRole("textbox", { name: "degree" }), "Bachelor's");
  await user.type(screen.getByRole("textbox", { name: "fieldOfStudy" }), "Industrial Design");
  await user.type(screen.getByRole("textbox", { name: "doubleMajor" }), "Computer Science");
  await user.click(screen.getByRole("button", { name: "add" }));

  expect(institution).toHaveValue("");
  expect(router.blocker?.enableBeforeUnload()).toBe(false);
  expect(router.blocker?.shouldBlockFn()).toBe(false);
  await user.type(institution, "Next school");
  expect(router.blocker?.enableBeforeUnload()).toBe(true);

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      degree: "Bachelor's",
      fieldOfStudy: "Industrial Design",
      doubleMajor: "Computer Science",
      institution: "Design University",
    }),
  );
});

it("links a selected directory school while preserving free text input", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<EducationForm onSave={onSave} />);

  const institution = screen.getByRole("combobox", { name: "institution" });
  await user.type(institution, "서울대");
  await user.click(await screen.findByRole("option", { name: /서울대학교/ }));
  expect(institution).toHaveValue("서울대학교");
  await user.click(screen.getByRole("button", { name: "add" }));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      institution: "서울대학교",
      institutionId: "seoul-national-university",
    }),
  );
});
