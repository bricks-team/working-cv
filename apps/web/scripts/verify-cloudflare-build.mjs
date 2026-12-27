import { createEmptyCvDocument } from "@working-cv/cv-document";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const output = resolve(import.meta.dirname, "../.cloudflare/output/v1/workers/default");
const client = resolve(output, "assets");
const server = resolve(output, "bundle/index.js");
const requiredAssets = [
  "_headers",
  "llms.txt",
  "favicon.ico",
  "favicon.svg",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "apple-touch-icon.png",
  "og-image.png",
  "working-cv-wordmark.svg",
];

if (!(existsSync(server) && existsSync(client))) {
  throw new Error("Cloudflare web build did not produce client and server bundles");
}

const missing = requiredAssets.filter((name) => !existsSync(resolve(client, name)));
if (missing.length > 0) {
  throw new Error(`Cloudflare web build is missing public assets: ${missing.join(", ")}`);
}

const staticHeaders = await readFile(resolve(client, "_headers"), "utf8");
if (
  !/^\/assets\/\*\r?\n[ \t]+Cache-Control: public, max-age=31536000, immutable\r?$/m.test(
    staticHeaders,
  )
) {
  throw new Error(
    "Serve fingerprinted /assets/ with public, one-year immutable caching in _headers",
  );
}

const immutableAssets = await readdir(resolve(client, "assets"));
if (immutableAssets.some((name) => !/-[A-Za-z0-9_-]{8,}\.[^.]+$/.test(name))) {
  throw new Error("Immutable browser caching requires content hashes on every /assets/ file");
}

const fonts = (
  await Promise.all(
    immutableAssets
      .filter((file) => file.endsWith(".css"))
      .map((file) => readFile(resolve(client, "assets", file), "utf8")),
  )
)
  .flatMap((css) =>
    Array.from(css.matchAll(/@font-face\s*\{(?<body>[^}]+)\}/g), ({ groups }) => groups.body),
  )
  .filter((body) => /font-family:\s*["']?Pretendard/i.test(body));
if (
  fonts.length === 0 ||
  fonts.some(
    (body) =>
      !/font-display:\s*optional\b/.test(body) || /url\(\s*["']?(?:https?:)?\/\//i.test(body),
  )
)
  throw new Error("Built Pretendard faces must use local URLs and optional display");
await Promise.all(
  [
    ["apple-touch-icon.png", true],
    ["og-image.png", false],
  ].map(async ([file, square]) => {
    const png = await readFile(resolve(client, file));
    if (
      png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
      png.toString("ascii", 12, 16) !== "IHDR"
    )
      throw new Error("Invalid brand PNG: " + file);
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    if (!width || !height || (square ? width !== height : width <= height))
      throw new Error("Unexpected brand image proportions: " + file);
  }),
);

const { default: handler } = await import(server);

function readPageHeading(html) {
  let heading = "";
  new HTMLRewriter()
    .on("main h1", {
      text(chunk) {
        heading += chunk.text;
      },
    })
    .transform(html);
  return heading.trim();
}

await Promise.all(
  [
    ["/legals/privacy", "Privacy Policy"],
    ["/legals/privacy?lang=ko", "개인정보 처리방침"],
  ].map(async ([path, heading]) => {
    const response = await handler.fetch(
      new Request(new URL(path, "https://www.working.cv"), {
        headers: { "accept-language": "en" },
      }),
    );
    const html = await response.text();
    if (
      response.status !== 200 ||
      !html.includes(`<title>${heading} | working.cv</title>`) ||
      readPageHeading(html) !== heading
    ) {
      throw new Error(`Cloudflare server bundle did not SSR the privacy route: ${path}`);
    }
  }),
);

const originalFetch = globalThis.fetch;
let forwardedCookie;
const apiOrigins = new Set();
const sessionCookies = [
  "session=refreshed; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800",
  "session_data=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
];
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  if (request.url.includes("/api/")) {
    apiOrigins.add(new URL(request.url).origin);
  }
  if (new URL(request.url).pathname === "/api/auth/get-session") {
    forwardedCookie = request.headers.get("cookie");
    return Response.json(
      {
        legalAccepted: forwardedCookie !== "session=legal-pending",
        session: { id: "test-session" },
        user: { id: "test-user", username: "ssr-check" },
      },
      { headers: sessionCookies.map((cookie) => ["Set-Cookie", cookie]) },
    );
  }
  if (new URL(request.url).pathname === "/api/graphql") {
    return Response.json({
      data: {
        cvByUsername: {
          avatarUrl: null,
          id: "test-cv",
          publicSnapshot: {
            payload: JSON.stringify({
              ...createEmptyCvDocument(),
              profile: { displayName: "Server Rendered Person", links: [] },
            }),
          },
        },
      },
    });
  }
  return originalFetch(input, init);
};

try {
  await Promise.all(
    ["/dashboard", "/me", "/insights", "/mcp"].flatMap((path) =>
      [
        [null, "/login"],
        ["session=legal-pending", "/onboarding/getting-started"],
      ].map(async ([cookie, target]) => {
        const url = new URL(path, "https://www.working.cv");
        const response = await handler.fetch(
          new Request(url, { headers: cookie ? { cookie } : undefined }),
        );
        const location = response.headers.get("location");
        if (
          response.status < 300 ||
          response.status >= 400 ||
          !location ||
          new URL(location, url).pathname !== target
        ) {
          throw new Error(`Workspace route ${path} must redirect incomplete sessions to ${target}`);
        }
      }),
    ),
  );

  const cf = { clientAcceptEncoding: "br;q=0, gzip" };
  const cvResponse = await handler.fetch(
    Object.assign(new Request("https://www.working.cv/ssr-check"), { cf }),
  );
  const cvHtml = await cvResponse.text();
  if (
    cvResponse.status !== 200 ||
    !cvHtml.includes("<title>Server Rendered Person | working.cv</title>") ||
    readPageHeading(cvHtml) !== "Server Rendered Person"
  ) {
    throw new Error("Cloudflare server bundle did not SSR the public CV route");
  }

  const home = await handler.fetch(new Request("https://www.working.cv/"));
  if (!home.ok) throw new Error("Cloudflare server bundle did not SSR the home page");
  await Promise.all(
    [
      ["Home", await home.text(), 1_100],
      ["Public CV", cvHtml, 1_300],
    ].map(async ([route, html, maxKiB]) => {
      const modules = new Set();
      new HTMLRewriter()
        .on('link[rel="modulepreload"]', {
          element(link) {
            const href = link.getAttribute("href");
            if (href?.startsWith("/assets/")) modules.add(href);
          },
        })
        .transform(html);
      if (!modules.size) throw new Error(`${route} has no client module preloads to verify`);
      const sizes = await Promise.all(
        Array.from(modules, async (href) => {
          const source = await readFile(resolve(client, `.${href}`));
          if (source.includes("DndDescribedBy") || source.includes("data-dashboard-ready")) {
            throw new Error(`${route} preloads editor code: ${href}`);
          }
          return source.length;
        }),
      );
      const bytes = sizes.reduce((sum, size) => sum + size, 0);
      if (bytes > maxKiB * 1024) {
        throw new Error(
          `${route} preloads ${(bytes / 1024).toFixed(1)} KiB, exceeding ${maxKiB} KiB`,
        );
      }
    }),
  );

  const dashboardResponse = await handler.fetch(
    Object.assign(
      new Request("https://www.working.cv/dashboard", {
        headers: { cookie: "session=test-session" },
      }),
      { cf },
    ),
  );
  const dashboardHtml = await dashboardResponse.text();
  if (
    dashboardResponse.status !== 200 ||
    forwardedCookie !== "session=test-session" ||
    !dashboardHtml.includes("<title>CV editor | working.cv</title>")
  ) {
    throw new Error("Cloudflare server bundle did not preserve the authenticated SSR boundary");
  }
  if (
    sessionCookies.some((cookie) => !dashboardResponse.headers.getSetCookie().includes(cookie)) ||
    !dashboardResponse.headers.get("cache-control")?.includes("no-store")
  ) {
    throw new Error("Authenticated SSR must forward all session cookies without caching them");
  }
  if (
    cvResponse.headers.get("content-encoding") !== "gzip" ||
    dashboardResponse.headers.has("content-encoding")
  ) {
    throw new Error(
      "Compress public HTML as the client accepts, never signed-in HTML: size leaks session data (BREACH)",
    );
  }
  if (apiOrigins.size !== 1 || !apiOrigins.has("https://api.working.cv")) {
    throw new Error(
      `Cloudflare server bundle targets an invalid API origin: ${[...apiOrigins].join(", ")}`,
    );
  }
} finally {
  globalThis.fetch = originalFetch;
}
