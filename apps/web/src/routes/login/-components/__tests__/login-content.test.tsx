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

vi.mock("../auth-forms", () => ({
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

  it("places the legal notice below the account creation message", () => {
    render(<LoginContent />);

    const accountMessage = screen.getByText("아직 계정이 없나요? 새 계정을 만들어 드릴게요.");
    const terms = screen.getByRole("link", { name: "서비스 이용약관" });
    const privacy = screen.getByRole("link", { name: "개인정보 처리방침" });
    const accountCopy = accountMessage.closest("p");
    const legalNotice = terms.closest("p");

    expect(accountCopy?.nextElementSibling).toContainElement(terms);
    expect(legalNotice?.parentElement).toHaveClass("mt-10");
    expect(terms).toHaveAttribute("href", "/legals/terms");
    expect(privacy).toHaveAttribute("href", "/legals/privacy");
  });
});
