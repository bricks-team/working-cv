import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { PositionForm } from "./position-form";

vi.mock("~/hooks/use-company-search", () => ({
  useCompanySearch: (search: string) => ({
    companies: search.toLowerCase().startsWith("nav")
      ? [
          {
            englishName: "NAVER",
            id: "naver",
            localName: "네이버",
            logoUrl: null,
            name: "NAVER",
            websiteUrl: "https://www.navercorp.com/",
          },
        ]
      : [],
    isSearching: false,
  }),
}));

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_, key) => () =>
        String(key)
          .replace(/^position_form_/, "")
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    },
  ),
}));

const initial = {
  id: "position-1",
  company: "Analytical Engines",
  description: null,
  role: "Programmer",
  startDate: "2026-06",
  endDate: "2026-08",
  employmentType: "full-time" as const,
  location: null,
  showInCv: true,
};

it("gives month triggers distinct names containing their value", () => {
  render(<PositionForm initial={initial} onSave={vi.fn()} />);

  const startDateTrigger = screen.getByRole("button", { name: "startDate 2026-06" });
  expect(startDateTrigger).toBeInTheDocument();
  expect(startDateTrigger).toHaveClass(
    "border-stroke-control",
    "bg-background-layer",
    "font-normal",
    "active:scale-100",
  );
  expect(screen.getByRole("button", { name: "endDate 2026-08" })).toBeInTheDocument();
  const triggerContent = startDateTrigger.firstElementChild;
  expect(triggerContent?.querySelector("[data-button-icon]")).toBe(
    triggerContent?.lastElementChild,
  );
});

it("submits a selected month in yyyy-MM form", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<PositionForm initial={initial} mode="edit" onSave={onSave} />);

  await user.click(screen.getByRole("button", { name: "startDate 2026-06" }));
  await user.click(screen.getByRole("button", { name: /July 2026/i }));
  await user.click(screen.getByRole("button", { name: "updatePosition" }));

  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ startDate: "2026-07" }));
});

it("lets an item be excluded from the CV while keeping its content", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<PositionForm initial={initial} mode="edit" onSave={onSave} />);

  const visibility = screen.getByRole("checkbox", { name: "itemVisibilityShowInCv" });
  expect(visibility).toBeChecked();
  await user.click(visibility);
  await user.click(screen.getByRole("button", { name: "updatePosition" }));

  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ showInCv: false }));
});

it("associates required errors and submits the edited field payload", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<PositionForm onSave={onSave} />);

  const company = screen.getByRole("combobox", { name: "company" });
  await user.click(screen.getByRole("button", { name: "addPosition" }));
  expect(company).toHaveAccessibleDescription("companyRequired");

  await user.type(company, "Babbage Labs");
  await user.type(screen.getByRole("textbox", { name: "role" }), "Engineer");
  await user.type(
    screen.getByRole("textbox", { name: "description" }),
    "Owned the runtime.\n\n- Reduced latency",
  );
  await user.click(screen.getByRole("button", { name: "addPosition" }));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      company: "Babbage Labs",
      description: "Owned the runtime.\n\n- Reduced latency",
      employmentType: "full-time",
      role: "Engineer",
    }),
  );
  expect(screen.queryByRole("textbox", { name: "highlights" })).not.toBeInTheDocument();
});

it("submits the selected employment type", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<PositionForm onSave={onSave} />);

  await user.type(screen.getByRole("combobox", { name: "company" }), "Babbage Labs");
  await user.type(screen.getByRole("textbox", { name: "role" }), "Engineer");
  const employmentType = screen.getByRole("combobox", { name: "employmentType" });
  expect(employmentType).toHaveTextContent("employmentTypeFullTime");
  employmentType.focus();
  await user.keyboard("{ArrowDown}");
  await user.click(await screen.findByRole("option", { name: "employmentTypeInternship" }));
  expect(employmentType).toHaveTextContent("employmentTypeInternship");
  await user.click(screen.getByRole("button", { name: "addPosition" }));

  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ employmentType: "internship" }));
});

it("links a selected directory company without rendering a missing logo", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<PositionForm onSave={onSave} />);

  await user.type(screen.getByRole("combobox", { name: "company" }), "nav");
  const companyOption = await screen.findByRole("option", { name: "NAVER" });
  expect(companyOption.querySelector("img")).toBeNull();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  await user.click(companyOption);
  const companyInput = screen.getByRole("combobox", { name: "company" });
  expect(companyInput).toHaveValue("NAVER");
  await user.type(screen.getByRole("textbox", { name: "role" }), "Engineer");
  expect(companyInput.closest("form")).toBeValid();
  await user.click(screen.getByRole("button", { name: "addPosition" }));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ company: "NAVER", companyId: "naver" }),
  );
});
