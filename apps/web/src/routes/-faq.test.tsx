import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SecurityFaqContent } from "./-components/security-faq-content";

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy(
    {},
    {
      get: (_target, property) => () => String(property),
    },
  ),
}));

vi.mock("~/paraglide/runtime", () => ({
  getLocale: () => "ko",
  isLocale: () => true,
  setLocale: vi.fn(),
}));

describe("security FAQ", () => {
  it("renders each security answer in an accessible disclosure", () => {
    render(<SecurityFaqContent />);

    expect(screen.getByRole("heading", { level: 1, name: "faq_title" })).toBeInTheDocument();
    expect(screen.getAllByRole("group")).toHaveLength(8);
    expect(screen.getByText("faq_database_answer")).toBeInTheDocument();
  });
});
