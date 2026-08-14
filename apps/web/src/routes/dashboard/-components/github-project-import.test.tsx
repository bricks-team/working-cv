import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { fetchGitHubRepositories } from "~/lib/github-repositories";
import { GitHubProjectImport } from "./github-project-import";

vi.mock("~/lib/github-repositories", async (importOriginal) => {
  const original = await importOriginal<typeof import("~/lib/github-repositories")>();
  return { ...original, fetchGitHubRepositories: vi.fn() };
});

vi.mock("~/paraglide/messages", () => ({
  m: new Proxy({}, { get: (_, key) => () => String(key) }),
}));

describe("GitHubProjectImport", () => {
  it("imports selected public repositories", async () => {
    const user = userEvent.setup();
    const onImport = vi.fn().mockResolvedValue(true);
    vi.mocked(fetchGitHubRepositories).mockResolvedValue([
      {
        createdAt: "2024-02-01",
        description: "A project",
        fork: false,
        htmlUrl: "https://github.com/acme/project",
        language: "TypeScript",
        name: "project",
        topics: [],
      },
    ]);

    render(<GitHubProjectImport onImport={onImport} />);
    await user.click(screen.getByRole("button", { name: "profile_form_github_action" }));
    await user.type(screen.getByRole("textbox", { name: "profile_form_github_username" }), "acme");
    await user.click(screen.getByRole("button", { name: "profile_form_github_search" }));
    expect(await screen.findByText("project")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: /project/ }));
    await user.click(screen.getByRole("button", { name: "profile_form_import_confirm" }));
    await waitFor(() =>
      expect(onImport).toHaveBeenCalledWith(
        expect.objectContaining({ projects: [expect.objectContaining({ title: "project" })] }),
      ),
    );
  });
});
