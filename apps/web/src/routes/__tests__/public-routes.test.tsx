import { describe, expect, it, vi } from "vitest";
import { router } from "~/router";
import { parsePublicCvPayload } from "~/lib/public-cv";

vi.mock("~/app/(protected)/dashboard/_components/dashboard-root", () => ({
  DashboardRoot: () => null,
}));

describe("public route tree", () => {
  it("builds the public and legal URLs through TanStack Router", () => {
    expect(router.buildLocation({ to: "/" }).pathname).toBe("/");
    expect(router.buildLocation({ to: "/login" }).pathname).toBe("/login");
    expect(router.buildLocation({ to: "/legals/privacy" }).pathname).toBe("/legals/privacy");
    expect(router.buildLocation({ to: "/legals/terms" }).pathname).toBe("/legals/terms");
    expect(router.buildLocation({ params: { username: "ada" }, to: "/$username" }).pathname).toBe(
      "/ada",
    );
    expect(
      router.buildLocation({ search: { section: "settings" }, to: "/dashboard" }),
    ).toMatchObject({
      pathname: "/dashboard",
      search: { section: "settings" },
    });
  });

  it("normalizes a valid public CV payload for the client view", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        positionOrder: ["position-1"],
        positions: [{ company: "Acme", id: "position-1", role: "Engineer" }],
        profile: { displayName: "Ada", links: null, skills: null },
        projectOrder: [],
        projects: [],
      }),
    );

    expect(data.profile).toMatchObject({ displayName: "Ada", links: [], skills: [] });
    expect(data.positions).toHaveLength(1);
  });

  it("rejects malformed public CV payloads", () => {
    expect(() => parsePublicCvPayload(JSON.stringify({ profile: null }))).toThrow(
      "Invalid public CV payload",
    );
  });
});
