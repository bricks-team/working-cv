import type { ImportedProject } from "~/lib/profile-import";

export interface GitHubRepository {
  createdAt: string;
  description: string | null;
  fork: boolean;
  htmlUrl: string;
  language: string | null;
  name: string;
  topics: string[];
}

type GitHubRepositoryErrorCode =
  | "invalid_username"
  | "not_found"
  | "rate_limited"
  | "request_failed";

export class GitHubRepositoryError extends Error {
  constructor(readonly code: GitHubRepositoryErrorCode) {
    super(code);
    this.name = "GitHubRepositoryError";
  }
}

function githubRepositoryUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "github.com" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function parseGitHubUsername(value: string) {
  const trimmed = value.trim();
  let username = trimmed.replace(/^@/, "");
  if (trimmed.includes("/")) {
    try {
      const url = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
      if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;
      username = url.pathname.split("/").find(Boolean) ?? "";
    } catch {
      return null;
    }
  }
  return /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username) ? username : null;
}

export async function fetchGitHubRepositories(
  input: string,
  fetcher: typeof fetch = fetch,
): Promise<GitHubRepository[]> {
  const username = parseGitHubUsername(input);
  if (!username) throw new GitHubRepositoryError("invalid_username");
  const response = await fetcher(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`,
    { headers: { Accept: "application/vnd.github+json" } },
  );
  if (response.status === 404) throw new GitHubRepositoryError("not_found");
  if (response.status === 403 || response.status === 429) {
    throw new GitHubRepositoryError("rate_limited");
  }
  if (!response.ok) throw new GitHubRepositoryError("request_failed");
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new GitHubRepositoryError("request_failed");
  return data.flatMap<GitHubRepository>((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Record<string, unknown>;
    const htmlUrl = githubRepositoryUrl(item.html_url);
    if (typeof item.name !== "string" || !htmlUrl) return [];
    return [
      {
        description:
          typeof item.description === "string" ? item.description.slice(0, 10_000) : null,
        createdAt: typeof item.created_at === "string" ? item.created_at : "",
        fork: item.fork === true,
        htmlUrl,
        language: typeof item.language === "string" ? item.language.slice(0, 80) : null,
        name: item.name.slice(0, 200),
        topics: Array.isArray(item.topics)
          ? item.topics
              .filter((topic): topic is string => typeof topic === "string")
              .map((topic) => topic.slice(0, 80))
              .slice(0, 7)
          : [],
      },
    ];
  });
}

export function repositoryToProject(repository: GitHubRepository): ImportedProject {
  const seenTags = new Set<string>();
  return {
    description: repository.description,
    endDate: null,
    kind: null,
    showInCv: true,
    startDate: /^\d{4}-(?:0[1-9]|1[0-2])/.test(repository.createdAt)
      ? repository.createdAt.slice(0, 7)
      : null,
    tags: [repository.language, ...repository.topics]
      .filter((value): value is string => Boolean(value))
      .filter((value) => {
        const key = value.normalize("NFKC").toLocaleLowerCase("en");
        if (seenTags.has(key)) return false;
        seenTags.add(key);
        return true;
      })
      .slice(0, 8),
    title: repository.name,
    url: repository.htmlUrl,
  };
}
