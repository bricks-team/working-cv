import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FaqContent } from "./-components/faq-content";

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

describe("FAQ", () => {
  it("groups service, sharing, and security answers in accessible disclosures", () => {
    render(<FaqContent />);

    expect(screen.getByRole("heading", { level: 1, name: "faq_title" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(3);
    expect(screen.getAllByRole("group")).toHaveLength(12);
    expect(screen.getByText("faq_service_answer")).toBeInTheDocument();
    expect(screen.getByText("faq_database_answer")).toBeInTheDocument();
  });
});
