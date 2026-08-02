import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n";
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

vi.mock("../../../../(protected)/dashboard/_components/auth-forms", () => ({
  AuthForms: () => <div />,
}));

describe("LoginContent", () => {
  it("names the login region with a visible heading and renders both legal links", () => {
    render(
      <I18nProvider locale="ko">
        <LoginContent />
      </I18nProvider>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "계정으로 계속하기" })).toBeVisible();
    expect(screen.getByRole("region", { name: "계정으로 계속하기" })).toBeVisible();
    expect(screen.getByRole("link", { name: "서비스 이용약관" })).toHaveAttribute(
      "href",
      "/legals/terms",
    );
    expect(screen.getByRole("link", { name: "개인정보 처리방침" })).toHaveAttribute(
      "href",
      "/legals/privacy",
    );
    expect(screen.queryByText(/<termsLink>/)).not.toBeInTheDocument();
  });
});
