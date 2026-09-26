import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { ComponentType } from "react";
import { DashboardDeferredContent } from "./dashboard-deferred-content";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

it("recovers a rejected feature chunk without remounting the editor", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const load = vi
    .fn<() => Promise<{ default: ComponentType<{ label: string }> }>>()
    .mockRejectedValueOnce(new Error("Chunk unavailable"))
    .mockResolvedValueOnce({ default: ({ label }) => <p>{label}</p> });
  const user = userEvent.setup();
  render(<DashboardDeferredContent load={load} componentProps={{ label: "Recovered workflow" }} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("error_description");
  await user.click(screen.getByRole("button", { name: "error_try_again" }));
  expect(await screen.findByText("Recovered workflow")).toBeInTheDocument();
  expect(load).toHaveBeenCalledTimes(2);
  error.mockRestore();
});

it("allows a pending preview to be cancelled with Escape", async () => {
  const load = vi.fn<() => Promise<{ default: ComponentType<object> }>>(
    () => new Promise(() => {}),
  );
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(<DashboardDeferredContent load={load} componentProps={{}} onCancel={onCancel} />);
  expect(screen.getByRole("dialog", { name: "dashboard_review_title" })).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("dashboard_loading");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(onCancel).toHaveBeenCalledOnce());
});
