import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
        accountRecovery: { available: false, enabled: false },
        encryptedDocument: null,
        publicSnapshot: null,
      },
    };
  },
}));

vi.mock("../encrypted-dashboard-editor", () => ({
  EncryptedDashboardEditor: ({ onLoadSettled }: { onLoadSettled: () => void }) => (
    <button onClick={onLoadSettled} type="button">
      Finish document unlock
    </button>
  ),
}));

vi.mock("~/paraglide/messages", () => ({
  m: {
    dashboard_loading: () => "Loading dashboard",
    dashboard_sections: () => "CV content",
    profile_form_add_link: () => "Add link",
    profile_form_avatar_choose: () => "Choose image",
    profile_form_save_profile: () => "Save profile",
    profile_form_skills_placeholder: () => "e.g. React, PostgreSQL, AWS",
  },
}));

import { DashboardRoot } from "../dashboard-root";

describe("DashboardRoot", () => {
  beforeEach(() => {
    const deferred = Promise.withResolvers<void>();
    relayState.pending = true;
    relayState.promise = deferred.promise;
    relayState.resolve = deferred.resolve;
  });

  it("shows the dashboard skeleton while the initial query is pending", () => {
    render(<DashboardRoot activeSection="profile" handle="alex" userId="user-1" />);

    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "CV content" })).toBeInTheDocument();
  });

  it("keeps one skeleton mounted across query and document loading", async () => {
    render(<DashboardRoot activeSection="profile" handle="alex" userId="user-1" />);
    const initialSkeleton = screen.getByRole("status", { name: "Loading dashboard" });

    await act(async () => {
      relayState.pending = false;
      relayState.resolve();
      await relayState.promise;
    });

    const finishUnlock = screen.getByText("Finish document unlock");
    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBe(initialSkeleton);
    expect(finishUnlock.closest("[aria-hidden='true']")).toBeInTheDocument();

    fireEvent.click(finishUnlock);

    await waitFor(() =>
      expect(screen.queryByRole("status", { name: "Loading dashboard" })).not.toBeInTheDocument(),
    );
    expect(finishUnlock.closest("[aria-hidden='true']")).not.toBeInTheDocument();
  });
});
