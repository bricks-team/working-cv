import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const relayState = vi.hoisted(() => ({
  pending: true,
  promise: Promise.resolve(),
  resolve: (() => undefined) as (value?: void | PromiseLike<void>) => void,
}));

vi.mock("react-relay", () => ({
  useLazyLoadQuery: () => {
    if (relayState.pending) throw relayState.promise;
    return {
      viewer: {
        document: null,
        publicSnapshot: null,
      },
    };
  },
}));

vi.mock("./dashboard-editor", () => ({
  DashboardEditor: ({ onLoadSettled }: { onLoadSettled: () => void }) => (
    <button onClick={onLoadSettled} type="button">
      Finish document load
    </button>
  ),
}));

const messageLabels: Record<string, string> = {
  dashboard_loading: "Loading dashboard",
  dashboard_sections: "CV content",
  profile_form_add_link: "Add link",
  profile_form_avatar_choose: "Choose image",
  profile_form_save_profile: "Save profile",
};

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_target, key: string) => () => messageLabels[key] ?? key,
    },
  ),
}));

import { DashboardRoot } from "./dashboard-root";

describe("DashboardRoot", () => {
  let elapsedMs = 0;

  beforeEach(() => {
    const deferred = Promise.withResolvers<void>();
    relayState.pending = true;
    relayState.promise = deferred.promise;
    relayState.resolve = deferred.resolve;
    elapsedMs = 0;
    vi.spyOn(performance, "now").mockImplementation(() => elapsedMs);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the dashboard skeleton while the initial query is pending", () => {
    render(<DashboardRoot activeSection="profile" handle="alex" />);

    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "CV content" })).toBeInTheDocument();
  });

  it("reveals the editor after the document is ready", async () => {
    elapsedMs = 0;
    render(<DashboardRoot activeSection="profile" handle="alex" />);

    await act(async () => {
      relayState.pending = false;
      relayState.resolve();
      await relayState.promise;
    });

    const finishLoad = screen.getByText("Finish document load");
    expect(finishLoad.closest("[aria-hidden='true']")).toBeInTheDocument();

    elapsedMs = 500;
    fireEvent.click(finishLoad);

    await waitFor(() =>
      expect(screen.queryByRole("status", { name: "Loading dashboard" })).not.toBeInTheDocument(),
    );
    expect(finishLoad.closest("[aria-hidden='true']")).not.toBeInTheDocument();
  });
});
