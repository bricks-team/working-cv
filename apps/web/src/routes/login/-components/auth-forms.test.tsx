import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "~/lib/auth-client";
import { AuthForms, getPostAuthCallbackURL } from "./auth-forms";

vi.mock("~/lib/auth-client", () => ({
  signIn: { social: vi.fn() },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(() => {
  (
    globalThis as typeof globalThis & { jsdom: { reconfigure: (options: { url: string }) => void } }
  ).jsdom.reconfigure({ url: "https://www.working.cv/login" });
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
});

describe("login authentication form", () => {
  it("sends an absolute dashboard callback URL for Google login", async () => {
    const user = userEvent.setup();

    render(<AuthForms />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Continue with Google" }));

    expect(signIn.social).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "google",
        callbackURL: "https://www.working.cv/dashboard",
      }),
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "http://localhost:8787/api/legal-acceptance",
      expect.objectContaining({ credentials: "include", method: "POST" }),
    );
  });

  it("returns to a working.cv OAuth authorization request after login", async () => {
    const user = userEvent.setup();
    const callbackUrl = "http://localhost:8787/oauth/authorize?client_id=codex&state=authenticated";

    render(<AuthForms callbackUrl={callbackUrl} />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Continue with Google" }));

    expect(signIn.social).toHaveBeenCalledWith(
      expect.objectContaining({ callbackURL: callbackUrl }),
    );
  });

  it("rejects an OAuth callback on another origin", () => {
    expect(getPostAuthCallbackURL("https://attacker.example/oauth/authorize")).toBe(
      "https://www.working.cv/dashboard",
    );
  });

  it("restores provider actions after returning through browser history", async () => {
    const user = userEvent.setup();

    render(<AuthForms />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Continue with Google" }));

    expect(screen.getByRole("button", { name: "Continue with Discord" })).toBeDisabled();

    fireEvent(window, new Event("pageshow"));

    expect(screen.getByRole("button", { name: "Continue with Discord" })).toBeEnabled();
  });

  it("requires explicit terms and age confirmation before social login", async () => {
    const user = userEvent.setup();
    render(<AuthForms />);

    const google = screen.getByRole("button", { name: "Continue with Google" });
    expect(google).toBeDisabled();

    await user.click(screen.getByRole("checkbox"));

    expect(google).toBeEnabled();
  });

  it("links the required confirmation to both legal documents", () => {
    render(<AuthForms />);

    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute(
      "href",
      "/legals/terms",
    );
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/legals/privacy",
    );
  });

  it("sends development login to the configured API origin with credentials", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => new Promise<Response>(() => undefined));

    render(<AuthForms />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Dev login" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8787/api/dev/login",
      expect.objectContaining({ credentials: "include", method: "POST" }),
    );
  });

  it("announces a development login failure and restores the action", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Development login failed", { status: 500 }),
    );

    render(<AuthForms />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Dev login" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't connect. Please try again.",
    );
    expect(screen.getByRole("button", { name: "Dev login" })).toBeEnabled();
  });
});
