// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

  it("commits a selected day and restores trigger focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <DatePicker
        locale="en-US"
        onChange={onChange}
        trigger={<button type="button">Choose day</button>}
        value={new Date(2026, 6, 20)}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Choose day" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: /Tuesday, July 21, 2026/ }));

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 6, 21));
    expect(trigger).toHaveFocus();
  });

  it("lays out a month with a weekday header and no adjacent month days", async () => {
    const user = userEvent.setup();

    render(
      <DatePicker
        locale="en-US"
        trigger={<button type="button">Open calendar</button>}
        value={new Date(2026, 1, 10)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));

    const grid = screen.getByRole("table", { name: "February 2026" });
    expect(within(grid).getAllByRole("columnheader")).toHaveLength(7);
    expect(within(grid).getAllByRole("button")).toHaveLength(28);
    expect(screen.getByRole("button", { name: /February 10, 2026/ })).toHaveAttribute(
      "data-selected",
      "",
    );
  });

  it("blocks a day past the maximum without hiding it", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <DatePicker
        locale="en-US"
        maxDate={new Date(2026, 6, 20)}
        onChange={onChange}
        trigger={<button type="button">Bounded calendar</button>}
        value={new Date(2026, 6, 20)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Bounded calendar" }));
    const blocked = screen.getByRole("button", { name: /July 21, 2026/ });

    expect(blocked).toHaveAttribute("aria-disabled", "true");
    await user.click(blocked);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("walks the grid with the arrow keys", async () => {
    const user = userEvent.setup();

    render(
      <DatePicker
        locale="en-US"
        trigger={<button type="button">Keyboard calendar</button>}
        value={new Date(2026, 6, 20)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Keyboard calendar" }));
    screen.getByRole("button", { name: /July 20, 2026/ }).focus();
    await user.keyboard("{ArrowDown}");

    expect(screen.getByRole("button", { name: /July 27, 2026/ })).toHaveFocus();
  });

  it("opens a year and month panel from the month label", async () => {
    const user = userEvent.setup();

    render(
      <DatePicker
        locale="en-US"
        trigger={<button type="button">Panel calendar</button>}
        value={new Date(2026, 6, 20)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Panel calendar" }));
    const toggle = screen.getByRole("button", { name: "Choose year and month" });
    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("spinbutton", { name: "Year" })).toHaveAttribute(
      "aria-valuetext",
      "2026",
    );
    expect(screen.getByRole("spinbutton", { name: "Month" })).toHaveAttribute(
      "aria-valuetext",
      "July",
    );
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("commits a selected month and restores trigger focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <MonthPicker
        locale="en-US"
        onChange={onChange}
        trigger={<button type="button">Choose month</button>}
        value={new Date(2026, 5, 1)}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Choose month" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "July 2026" }));

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 6, 1));
    expect(trigger).toHaveFocus();
  });

  it("moves the visible year through its navigation controls", async () => {
    const user = userEvent.setup();

    render(
      <MonthPicker
        locale="en-US"
        trigger={<button type="button">Choose month</button>}
        value={new Date(2026, 5, 1)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Choose month" }));
    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByRole("list", { name: "2027" })).toBeVisible();
  });

  it("opens the month view at the selected value instead of the current year", async () => {
    const user = userEvent.setup();

    render(
      <MonthPicker
        locale="en-US"
        trigger={<button type="button">Choose selected month</button>}
        value={new Date(2020, 2, 1)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Choose selected month" }));

    expect(screen.getByRole("button", { name: "March 2020" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("uses the default view date when the value is empty", async () => {
    const user = userEvent.setup();

    render(
      <MonthPicker
        defaultViewDate={new Date(2020, 2, 1)}
        locale="en-US"
        trigger={<button type="button">Choose initial month</button>}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Choose initial month" }));

    expect(screen.getByRole("button", { name: "March 2020" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("list", { name: "2020" })).toBeVisible();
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

describe("date range picker", () => {
  it("opens a range on the first click and closes it on the second", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <DateRangePicker
        defaultViewDate={new Date(2026, 6, 1)}
        locale="en-US"
        onChange={onChange}
        trigger={<button type="button">Choose range</button>}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Choose range" }));
    await user.click(screen.getByRole("button", { name: /July 10, 2026/ }));
    await user.click(screen.getByRole("button", { name: /July 14, 2026/ }));

    expect(onChange).toHaveBeenNthCalledWith(1, [new Date(2026, 6, 10), null]);
    expect(onChange).toHaveBeenNthCalledWith(2, [new Date(2026, 6, 10), new Date(2026, 6, 14)]);
  });

  it("moves the start when the second click lands before it", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <DateRangePicker
        defaultViewDate={new Date(2026, 6, 1)}
        locale="en-US"
        onChange={onChange}
        trigger={<button type="button">Choose range</button>}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Choose range" }));
    await user.click(screen.getByRole("button", { name: /July 14, 2026/ }));
    await user.click(screen.getByRole("button", { name: /July 10, 2026/ }));

    expect(onChange).toHaveBeenLastCalledWith([new Date(2026, 6, 10), null]);
  });

  it("marks the days between the bounds as in range", async () => {
    const user = userEvent.setup();

    render(
      <DateRangePicker
        endDate={new Date(2026, 6, 14)}
        locale="en-US"
        startDate={new Date(2026, 6, 10)}
        trigger={<button type="button">Show range</button>}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Show range" }));

    expect(screen.getByRole("button", { name: /July 10, 2026/ })).toHaveAttribute(
      "data-range-start",
      "",
    );
    expect(screen.getByRole("button", { name: /July 12, 2026/ })).toHaveAttribute(
      "data-in-range",
      "",
    );
    expect(screen.getByRole("button", { name: /July 14, 2026/ })).toHaveAttribute(
      "data-range-end",
      "",
    );
    expect(screen.getByRole("button", { name: /July 15, 2026/ })).not.toHaveAttribute(
      "data-in-range",
    );
  });
});
