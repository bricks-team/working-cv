import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthForms } from "../auth-forms";

vi.mock("~/lib/auth-client", () => ({
  signIn: { social: vi.fn() },
}));

vi.mock("~/lib/i18n", () => ({
  useTranslations: () => (key: string) =>
    key === "error" ? "Couldn't connect. Please try again." : key,
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AuthForms", () => {
  it("sends development login to the configured API origin with credentials", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => new Promise<Response>(() => undefined));

    render(<AuthForms />);
    await user.click(screen.getByRole("button", { name: "Dev login" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8787/api/dev/login",
      expect.objectContaining({ credentials: "include", method: "POST" }),
    );
  });

  it("announces a development login failure and restores the action", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Development login failed", { status: 500 }),
    );

    render(<AuthForms />);
    await user.click(screen.getByRole("button", { name: "Dev login" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't connect. Please try again.",
    );
    expect(screen.getByRole("button", { name: "Dev login" })).toBeEnabled();
  });
});
