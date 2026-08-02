// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { enUS } from "date-fns/locale";
import { describe, expect, it, vi } from "vitest";
import { DatePicker, DateRangePicker, MonthPicker, MonthRangePicker } from ".";

describe("date pickers", () => {
  it("provides named default triggers for every picker", () => {
    render(
      <>
        <DatePicker ariaLabel="Choose date" />
        <MonthPicker ariaLabel="Choose month" />
        <DateRangePicker ariaLabel="Choose date range" />
        <MonthRangePicker ariaLabel="Choose month range" />
      </>,
    );

    expect(screen.getByRole("button", { name: "Choose date" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Choose month" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Choose date range" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Choose month range" })).toBeVisible();
  });

  it("commits a selected month and restores trigger focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <MonthPicker
        locale={enUS}
        onChange={onChange}
        trigger={<button type="button">Choose month</button>}
        value={new Date(2026, 5, 1)}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Choose month" });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: /July 2026/i }));

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 6, 1));
    expect(trigger).toHaveFocus();
  });

  it("moves the visible month through its navigation controls", async () => {
    const user = userEvent.setup();

    render(
      <MonthPicker
        locale={enUS}
        trigger={<button type="button">Choose month</button>}
        value={new Date(2026, 5, 1)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Choose month" }));

    const listbox = screen.getByRole("listbox");
    const initialMonth = listbox.getAttribute("aria-label");
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByRole("listbox")).not.toHaveAttribute("aria-label", initialMonth);
  });

  it("uses Korean navigation labels for the default locale", async () => {
    const user = userEvent.setup();

    render(
      <MonthPicker trigger={<button type="button">월 선택</button>} value={new Date(2026, 5, 1)} />,
    );

    await user.click(screen.getByRole("button", { name: "월 선택" }));

    expect(screen.getByRole("button", { name: "이전" })).toBeVisible();
    expect(screen.getByRole("button", { name: "다음" })).toBeVisible();
  });
});
