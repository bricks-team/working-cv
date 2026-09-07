import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { PropsWithChildren } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UsernameSetup } from "./username-setup";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn().mockResolvedValue(undefined),
  updateUser: vi.fn(),
}));

vi.mock("~/lib/auth-client", () => ({
  authClient: { updateUser: mocks.updateUser },
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
}));

vi.mock("motion/react", () => {
  function MotionDiv({ children, className }: PropsWithChildren<{ className?: string }>) {
    return <div className={className}>{children}</div>;
  }

  function MotionForm({
    children,
    className,
    onSubmit,
  }: PropsWithChildren<{
    className?: string;
    onSubmit?: React.FormEventHandler<HTMLFormElement>;
  }>) {
    return (
      <form className={className} onSubmit={onSubmit}>
        {children}
      </form>
    );
  }

  function MotionHeading({ children, className }: PropsWithChildren<{ className?: string }>) {
    return <h1 className={className}>{children}</h1>;
  }

  return {
    motion: { div: MotionDiv, form: MotionForm, h1: MotionHeading },
    useReducedMotion: () => true,
  };
});

afterEach(() => {
  mocks.navigate.mockClear();
  mocks.updateUser.mockReset();
});

describe("UsernameSetup", () => {
  it("enables controls after hydration", async () => {
    render(<UsernameSetup />);

    await waitFor(() => expect(screen.getByRole("textbox", { name: "Username" })).toBeEnabled());
    expect(screen.getByRole("textbox", { name: "Username" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("shows the button spinner while saving and navigates after success", async () => {
    const user = userEvent.setup();
    let resolveUpdate: (value: { error: null }) => void = () => undefined;
    mocks.updateUser.mockReturnValue(
      new Promise<{ error: null }>((resolve) => {
        resolveUpdate = resolve;
      }),
    );

    render(<UsernameSetup />);
    const input = screen.getByRole("textbox", { name: "Username" });
    await waitFor(() => expect(input).toBeEnabled());
    await user.type(input, "ada");

    const button = screen.getByRole("button", { name: "Continue" });
    await user.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("output")).toBeInTheDocument();
    expect(mocks.updateUser).toHaveBeenCalledWith({ username: "ada" });

    resolveUpdate({ error: null });
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith({ replace: true, to: "/dashboard" }),
    );
  });

  it("announces a save failure and restores the action", async () => {
    const user = userEvent.setup();
    mocks.updateUser.mockRejectedValue(new Error("Request failed"));

    render(<UsernameSetup />);
    const input = screen.getByRole("textbox", { name: "Username" });
    await waitFor(() => expect(input).toBeEnabled());
    await user.type(input, "ada");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Couldn't set that username"),
    );
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });
});
