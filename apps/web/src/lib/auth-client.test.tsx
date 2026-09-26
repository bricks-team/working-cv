import { beforeEach, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock("better-auth/react", () => ({ createAuthClient: () => ({ signOut: client.signOut }) }));
vi.mock("~/lib/browser-api/client", () => ({
  resolveBrowserApi: () => ({ serverUrl: "https://api.test" }),
}));
import { signOut } from "./auth-client";

beforeEach(() => {
  sessionStorage.clear();
  client.signOut.mockReset();
});

it("clears private recovery drafts before a successful sign-out redirect", async () => {
  sessionStorage.setItem("working-cv:draft:alice:profile", "private");
  sessionStorage.setItem("unrelated", "keep");
  client.signOut.mockImplementation(async ({ fetchOptions }) => fetchOptions.onSuccess({}));
  const onSuccess = vi.fn(() => {
    expect(sessionStorage.getItem("working-cv:draft:alice:profile")).toBeNull();
    expect(sessionStorage.getItem("unrelated")).toBe("keep");
  });
  await signOut({ fetchOptions: { onSuccess } });
  expect(onSuccess).toHaveBeenCalledOnce();
});

it("retains recovery drafts when sign-out fails", async () => {
  sessionStorage.setItem("working-cv:draft:alice:profile", "private");
  client.signOut.mockResolvedValue({ error: { message: "Offline" } });
  await signOut();
  expect(sessionStorage.getItem("working-cv:draft:alice:profile")).toBe("private");
});
