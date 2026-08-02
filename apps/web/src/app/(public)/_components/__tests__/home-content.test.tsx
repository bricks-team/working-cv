import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import { HomeContent } from "../home-content";

vi.mock("~/lib/i18n", () => ({
  useTranslations: () => {
    const translate = (key: string) => key;
    translate.rich = (key: string) => key;
    return translate;
  },
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: PropsWithChildren<{ to: string }>) => <a href={to}>{children}</a>,
}));

vi.mock("motion/react", () => ({
  motion: {
    div: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => (
      <div {...props}>{children}</div>
    ),
    h1: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => (
      <h1 {...props}>{children}</h1>
    ),
  },
  useReducedMotion: () => true,
}));

describe("HomeContent", () => {
  it("centers its logo and action group on the hero axis", () => {
    render(<HomeContent />);

    expect(screen.getByRole("heading", { name: "title" }).parentElement).toHaveClass(
      "flex",
      "flex-col",
      "items-center",
    );
  });
});
