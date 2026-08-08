import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "~/paraglide/runtime";
import { LoginContent } from "../login-content";

vi.mock("motion/react", () => ({
  motion: {
    div: ({ children, className }: PropsWithChildren<{ className?: string }>) => (
      <div className={className}>{children}</div>
    ),
    h1: ({ children, className, id }: PropsWithChildren<{ className?: string; id?: string }>) => (
      <h1 className={className} id={id}>
        {children}
      </h1>
    ),
    p: ({ children, className }: PropsWithChildren<{ className?: string }>) => (
      <p className={className}>{children}</p>
    ),
  },
  useReducedMotion: () => true,
}));

vi.mock("~/components/auth-forms", () => ({
  AuthForms: () => <div />,
}));

describe("LoginContent", () => {
  beforeEach(() => {
    setLocale("ko", { reload: false });
  });

  afterEach(() => {
    setLocale("en", { reload: false });
  });

  it("names the login region with a visible heading", () => {
    render(<LoginContent />);

    expect(screen.getByRole("heading", { level: 1, name: "계정으로 계속하기" })).toBeVisible();
    expect(screen.getByRole("region", { name: "계정으로 계속하기" })).toBeVisible();
  });
});
