import { describe, expect, it, vi } from "vitest";
import {
  fetchGitHubRepositories,
  GitHubRepositoryError,
  parseGitHubUsername,
  repositoryToProject,
} from "./github-repositories";

describe("GitHub repository import", () => {
  it("accepts usernames and GitHub profile URLs", () => {
    expect(parseGitHubUsername("octocat")).toBe("octocat");
    expect(parseGitHubUsername("https://github.com/octocat")).toBe("octocat");
    expect(parseGitHubUsername("not a user")).toBeNull();
  });

  it("loads public repositories through the official API and maps project fields", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            description: "A project",
            created_at: "2024-02-12T00:00:00Z",
            fork: false,
            html_url: "https://github.com/octocat/hello-world",
            language: "TypeScript",
            name: "hello-world",
            pushed_at: "2026-08-12T00:00:00Z",
            topics: ["resume", "typescript"],
          },
        ]),
        { status: 200 },
      ),
    );

    const repositories = await fetchGitHubRepositories("octocat", fetcher);
    const [repository] = repositories;
    expect(repository).toBeDefined();
    expect(fetcher).toHaveBeenCalledWith(
      "https://api.github.com/users/octocat/repos?per_page=100&sort=updated&type=owner",
      expect.any(Object),
    );
    if (!repository) return;
    expect(repositoryToProject(repository)).toEqual({
      description: "A project",
      endDate: null,
      kind: null,
      showInCv: true,
      startDate: "2024-02",
      tags: ["TypeScript", "resume"],
      title: "hello-world",
      url: "https://github.com/octocat/hello-world",
    });
  });

  it("distinguishes rate limits and rejects non-GitHub repository URLs", async () => {
    await expect(
      fetchGitHubRepositories(
        "octocat",
        vi.fn().mockResolvedValue(new Response(null, { status: 429 })),
      ),
    ).rejects.toEqual(new GitHubRepositoryError("rate_limited"));

    const repositories = await fetchGitHubRepositories(
      "octocat",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify([{ html_url: "https://example.com/repo", name: "repo" }]), {
          status: 200,
        }),
      ),
    );
    expect(repositories).toEqual([]);
  });
});
