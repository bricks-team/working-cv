import { requestBrowser } from "~/lib/browser-api/client";

const SITE_ORIGIN = "https://www.working.cv";
const SITEMAP_PAGE_SIZE = 24;
const SITEMAP_MAX_PROFILES = 5000;

/** Routes that render the same public content for every visitor. */
export const STATIC_PATHS = [
  "/",
  "/explore",
  "/faq",
  "/support",
  "/legals/privacy",
  "/legals/terms",
] as const;

/** Authenticated and transactional routes carry no ranking value and must stay out of the index. */
const DISALLOWED_PATHS = ["/api/", "/dashboard", "/login", "/onboarding", "/s/"] as const;

const DISCOVERABLE_USERNAMES_QUERY = `query SitemapProfiles($cursor: String, $limit: Int!) {
  discoverableCvs(cursor: $cursor, limit: $limit) {
    items { username }
    nextCursor
  }
}`;

interface DiscoverableUsernamesResponse {
  data?: {
    discoverableCvs?: {
      items?: { username?: string | null }[];
      nextCursor?: string | null;
    };
  };
}

export function renderRobotsTxt(origin = SITE_ORIGIN) {
  return [
    "User-agent: *",
    ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
    "Allow: /",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderSitemapXml(paths: readonly string[], origin = SITE_ORIGIN) {
  const entries = paths
    .map((path) => `  <url><loc>${escapeXml(new URL(path, origin).href)}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export async function loadDiscoverableUsernames(
  fetchPage: (cursor: string | null) => Promise<DiscoverableUsernamesResponse>,
  cursor: string | null = null,
  collected: readonly string[] = [],
): Promise<string[]> {
  const listing = (await fetchPage(cursor)).data?.discoverableCvs;
  const usernames = [
    ...collected,
    ...(listing?.items ?? [])
      .map((item) => item.username)
      .filter((username): username is string => Boolean(username)),
  ];
  const nextCursor = listing?.nextCursor ?? null;

  if (!nextCursor || usernames.length >= SITEMAP_MAX_PROFILES) {
    return usernames.slice(0, SITEMAP_MAX_PROFILES);
  }
  return loadDiscoverableUsernames(fetchPage, nextCursor, usernames);
}

async function fetchDiscoverablePage(cursor: string | null) {
  const response = await requestBrowser("/api/graphql", {
    body: JSON.stringify({
      query: DISCOVERABLE_USERNAMES_QUERY,
      variables: { cursor, limit: SITEMAP_PAGE_SIZE },
    }),
    headers: { "content-type": "application/json" },
    method: "POST",
  });
  return (await response.json()) as DiscoverableUsernamesResponse;
}

/**
 * Serves the crawler contract ahead of the application router.
 * Returns null when the request is not a crawler route.
 */
export async function handleSeoRoute(request: Request): Promise<Response | null> {
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return null;

  if (pathname === "/robots.txt") {
    return new Response(renderRobotsTxt(origin), {
      headers: {
        "cache-control": "public, max-age=3600",
        "content-type": "text/plain; charset=utf-8",
      },
    });
  }

  if (pathname !== "/sitemap.xml") return null;

  let usernames: string[] = [];
  try {
    usernames = await loadDiscoverableUsernames(fetchDiscoverablePage);
  } catch {
    // A directory outage must not take the static sitemap entries down with it.
    usernames = [];
  }

  return new Response(
    renderSitemapXml(
      [...STATIC_PATHS, ...usernames.map((username) => `/${encodeURIComponent(username)}`)],
      origin,
    ),
    {
      headers: {
        "cache-control": "public, max-age=3600",
        "content-type": "application/xml; charset=utf-8",
      },
    },
  );
}
