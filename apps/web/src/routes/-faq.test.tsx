import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  it("groups service, sharing, and security answers in accessible disclosures", async () => {
    const user = userEvent.setup();
    render(<FaqContent locale="ko" />);

    expect(screen.getByRole("heading", { level: 1, name: "faq_title" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(3);
    const triggers = screen.getAllByRole("button");
    expect(triggers).toHaveLength(12);
    expect(screen.queryByText("faq_service_answer")).not.toBeInTheDocument();

    const serviceTrigger = screen.getByRole("button", { name: "faq_service_question" });
    await user.click(serviceTrigger);

    expect(serviceTrigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("faq_service_answer")).toBeInTheDocument();
    expect(screen.queryByText("faq_database_answer")).not.toBeInTheDocument();
  });
});
