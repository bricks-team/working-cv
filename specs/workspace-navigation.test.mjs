import assert from "node:assert/strict";
import { test } from "node:test";
import { spyOn } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import {
  extractLocaleFromRequestAsync,
  getLocale,
  locales,
  overwriteGetLocale,
} from "../apps/web/src/paraglide/runtime.js";
import { m } from "../apps/web/src/paraglide/messages.js";
import { getUsernameErrorMessage } from "../apps/web/src/lib/forms/validators.ts";
import {
  DirectorySearchCache,
  normalizeDirectorySearch,
} from "../apps/web/src/hooks/directory-search-cache.ts";
import {
  CompanyCombobox,
  SchoolCombobox,
} from "../apps/web/src/routes/dashboard/-components/directory-combobox.tsx";
import { renderCvPdfBlob } from "../apps/web/src/lib/render-cv-pdf.tsx";
import { CvView } from "../apps/web/src/components/cv-view.tsx";
import { DashboardPreviewTools } from "../apps/web/src/routes/dashboard/-components/dashboard-preview-tools.tsx";
import { DashboardPanelSkeleton } from "../apps/web/src/routes/dashboard/-components/dashboard-skeleton.tsx";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { createRequestHandler } from "@tanstack/react-router/ssr/server";
import * as sessions from "../apps/web/src/lib/session.functions.ts";
import { Route } from "../apps/web/src/routes/_workspace.tsx";
import dashboard from "../apps/web/src/__generated__/DashboardQuery.graphql.ts";

const previousServer = process.env.VITE_SERVER_URL;
process.env.VITE_SERVER_URL = "http://127.0.0.1:8787";
const { routeTree } = await import("../apps/web/src/routeTree.gen.ts").finally(() => {
  if (previousServer === undefined) delete process.env.VITE_SERVER_URL;
  else process.env.VITE_SERVER_URL = previousServer;
});
const router = createRouter({
  routeTree,
  history: createMemoryHistory({ initialEntries: ["/dashboard?resume=second"] }),
});

await test("persistent-shell", () => {
  for (const path of ["/dashboard", "/me", "/insights", "/mcp"]) {
    const matches = router.matchRoutes(path, {});
    assert.equal(matches.at(-2).routeId, Route.id, path);
    assert.equal(matches.at(-1).pathname, path);
  }
  assert.equal(Route.options.shouldReload({ cause: "stay" }), false);
  assert.equal(Route.options.shouldReload({ cause: "enter" }), true);
});

await test("the editor chunk can load without entering the authenticated route", async () => {
  const workspace = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/me?resume=second"] }),
  });
  const session = spyOn(sessions, "getServerSession").mockImplementation(assert.fail);
  try {
    const editor = workspace.routesById["/_workspace/dashboard"];
    await workspace.loadRouteChunk(editor);
    assert.equal(typeof editor.options.component, "function");
    assert.equal(workspace.history.location.href, "/me?resume=second");
    assert.equal(session.mock.calls.length, 0);
  } finally {
    session.mockRestore();
  }
});

await test("automatic and explicit language choices agree on the server and client", async () => {
  const cases = [
    ["PARAGLIDE_LOCALE=ja", "ko-KR", ["ko-KR"], "ko"],
    [
      "WORKING_CV_LANGUAGE_PREFERENCE=auto; PARAGLIDE_LOCALE=ja",
      "fr, ko;q=0.4, zh-TW;q=0.8",
      ["fr", "zh-TW", "ko"],
      "zh-Hant",
    ],
    ["PARAGLIDE_LOCALE=ja; WORKING_CV_LANGUAGE_PREFERENCE=auto", "de", ["de"], "en"],
    ["PARAGLIDE_LOCALE=en; WORKING_CV_LANGUAGE_PREFERENCE=ko", "ja", ["ja"], "ko"],
    ["WORKING_CV_LANGUAGE_PREFERENCE=ja", "ko-KR", ["ko-KR"], "ja"],
  ];
  await Promise.all(
    cases.map(async ([cookie, acceptLanguage, , expected]) => {
      const request = new Request("https://example.test/dashboard", {
        headers: { cookie, "accept-language": acceptLanguage },
      });
      assert.equal(await extractLocaleFromRequestAsync(request), expected);
    }),
  );
  const previousNavigator = globalThis.navigator;
  const previousDocument = globalThis.document;
  try {
    for (const [cookie, , languages, expected] of cases) {
      globalThis.document = { cookie };
      globalThis.navigator = { languages };
      assert.equal(getLocale(), expected);
    }
  } finally {
    globalThis.navigator = previousNavigator;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

await test("closed directory inputs are idle and normalized empty results stay locale-scoped", () => {
  for (const component of [CompanyCombobox, SchoolCombobox]) {
    const markup = renderToStaticMarkup(
      createElement(component, {
        ariaLabel: "Directory",
        onChange: assert.fail,
        placeholder: "Directory",
        value: "㈜",
      }),
    );
    assert.match(markup, /aria-expanded="false"/);
    assert.match(markup, /aria-busy="false"/);
  }
  const cache = new DirectorySearchCache();
  cache.set("ko", normalizeDirectorySearch("  ㈜  "), []);
  for (let index = 0; index < 49; index++) cache.set("en", String(index), [index]);
  assert.deepEqual(cache.get("ko", "(주)"), []);
  assert.equal(cache.get("en", "(주)"), undefined);
  cache.set("en", "(주)", ["Company"]);
  assert.equal(cache.get("en", "0"), undefined);
  assert.deepEqual(cache.get("ko", "(주)"), []);
});

await test("link-behavior", () => {
  assert.deepEqual(Route.options.validateSearch({ resume: "" }), {});
  assert.deepEqual(Route.options.validateSearch({ resume: "second" }), { resume: "second" });
  for (const to of ["/me", "/insights", "/mcp"]) {
    assert.equal(router.buildLocation({ to, search: {} }).href, to + "?resume=second");
  }
  const original = getLocale;
  try {
    overwriteGetLocale(() => "en");
    const checklist = renderToStaticMarkup(
      createElement(
        RouterContextProvider,
        { router },
        createElement(DashboardPreviewTools, {
          document: createEmptyCvDocument(),
          onSectionChange: assert.fail,
        }),
      ),
    );
    const destination = router.buildLocation({
      to: "/dashboard",
      search: { section: "settings", tab: "data" },
    });
    assert.equal(destination.search.resume, "second");
    assert.ok(checklist.includes(`href="${destination.href.replaceAll("&", "&amp;")}"`));
  } finally {
    overwriteGetLocale(original);
  }
});

await test("workspace links survive login and onboarding", async () => {
  const session = spyOn(sessions, "getServerSession");
  async function redirectFrom(path, currentSession) {
    session.mockResolvedValue(currentSession);
    const response = await createRequestHandler({
      createRouter: () => createRouter({ routeTree }),
      request: new Request(new URL(path, "https://app.example")),
    })(assert.fail);
    assert.equal(response.status, 307, path);
    return response.headers.get("Location");
  }
  try {
    const destination = "/dashboard?resume=second&section=settings&tab=data";
    const callback = new URLSearchParams({ callbackUrl: destination });
    const login = await redirectFrom(`${destination}&extra=discard`, null);
    assert.equal(login, `/login?${callback}`);
    const newUser = { legalAccepted: false, user: {} };
    assert.equal(await redirectFrom(login, newUser), destination);
    const onboarding = await redirectFrom(destination, newUser);
    assert.equal(onboarding, `/onboarding/getting-started?${callback}`);
    assert.equal(await redirectFrom(destination, { legalAccepted: true, user: {} }), onboarding);
    assert.equal(await redirectFrom(onboarding, null), login);
    const member = { legalAccepted: true, user: { username: "owner" } };
    assert.equal(await redirectFrom(onboarding, member), destination);
    assert.equal(await redirectFrom("/login", member), "/dashboard");
  } finally {
    session.mockRestore();
  }
});

await test("auth callbacks allow only workspace selections or server authorization", () => {
  process.env.VITE_SERVER_URL = "http://127.0.0.1:8787";
  try {
    const oauth = "http://127.0.0.1:8787/oauth/authorize?client_id=app&state=a%26b";
    for (const path of ["/login", "/onboarding/getting-started"]) {
      for (const [callbackUrl, expected] of [
        [oauth, oauth],
        ["https://outside.example/oauth/authorize", undefined],
        ["http://127.0.0.1:8787/dashboard", undefined],
        ["//outside.example/dashboard", undefined],
        ["/login", undefined],
        ["/onboarding/getting-started", undefined],
        ["/dashboard?section=positions&tab=data&preset=7d#extra", "/dashboard?section=positions"],
        ["/insights?resume=sec%26ond&preset=7d", "/insights?resume=sec%26ond&preset=7d"],
        [
          "/insights?from=2026-03-01&to=2026-03-15&preset=7d",
          "/insights?from=2026-03-01&to=2026-03-15",
        ],
        ["/insights?from=2026-03-02&to=2026-03-01&section=settings", "/insights"],
        ["/me?resume=second&callbackUrl=elsewhere", "/me?resume=second"],
        ["/mcp?resume=second&tab=data", "/mcp?resume=second"],
      ]) {
        assert.equal(router.matchRoutes(path, { callbackUrl }).at(-1).search.callbackUrl, expected);
      }
    }
  } finally {
    if (previousServer === undefined) delete process.env.VITE_SERVER_URL;
    else process.env.VITE_SERVER_URL = previousServer;
  }
});

await test("draft-revision", () => {
  const viewer = dashboard.operation.selections.find((field) => field.name === "viewer");
  const document = viewer.selections.find((field) => field.name === "document");
  assert.ok(
    document.args.some((arg) => arg.name === "resumeId" && arg.variableName === "resumeId"),
  );
  for (const name of ["payload", "revision", "version"]) {
    assert.ok(
      document.selections.some((field) => field.name === name),
      name,
    );
  }
});

await test("noninteractive-previews", () => {
  const original = getLocale;
  try {
    overwriteGetLocale(() => "en");
    for (const activeSection of ["profile", "settings", "positions"]) {
      const markup = renderToStaticMarkup(
        createElement(
          RouterContextProvider,
          { router },
          createElement(DashboardPanelSkeleton, { activeSection }),
        ),
      );
      assert.match(markup, /^<[^>]+\baria-hidden="true"/);
      assert.match(markup, /^<[^>]+\binert=""/);
    }
  } finally {
    overwriteGetLocale(original);
  }
});

await test("username validation normalizes public handles and reports localized errors", () => {
  const original = getLocale;
  try {
    for (const locale of locales) {
      overwriteGetLocale(() => locale);
      assert.equal(getUsernameErrorMessage("  My-Profile_3  "), undefined);
      assert.equal(getUsernameErrorMessage("  "), m.username_errors_required());
      assert.equal(getUsernameErrorMessage(" AB "), m.username_errors_min_length());
      assert.equal(getUsernameErrorMessage("owner/path"), m.username_errors_invalid_chars());
      assert.equal(getUsernameErrorMessage("  DashBoard "), m.username_errors_reserved());
    }
  } finally {
    overwriteGetLocale(original);
  }
});

await test("public-link-labels", async () => {
  const original = getLocale;
  try {
    overwriteGetLocale(() => "en");
    const document = {
      ...createEmptyCvDocument(),
      username: "owner",
      profile: {
        displayName: "Owner",
        website: "https://www.example.test/",
        links: [
          { label: "Portfolio", url: "https://example.test/folio" },
          { label: "Blog", url: "HTTPS://blog.test/posts" },
          { label: "Code", url: "https://code.test/first" },
          { label: "Code", url: "https://code.test/second" },
          { label: "Contact", url: "mailto:owner@example.test" },
          { label: "Phone", url: "tel:+12025550100" },
        ],
      },
    };
    const markup = renderToStaticMarkup(createElement(CvView, document));
    const { getDocument } = await import("pdfjs-dist");
    const blob = await renderCvPdfBlob(document);
    const loading = getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
    try {
      const page = await (await loading.promise).getPage(1);
      const visibleText = (await page.getTextContent()).items.map((item) => item.str).join(" ");
      for (const label of [
        m.profile_form_website(),
        "Portfolio",
        "blog.test",
        "code.test/first",
        "code.test/second",
        "mailto:owner@example.test",
        "tel:+12025550100",
      ]) {
        assert.ok(markup.includes(`>${label}<`), label);
        assert.ok(visibleText.includes(label), visibleText);
      }
      assert.ok(markup.includes('href="https://example.test/folio"'));
      assert.ok(
        (await page.getAnnotations()).some(({ url }) => url === "https://example.test/folio"),
      );
    } finally {
      await loading.destroy();
    }
  } finally {
    overwriteGetLocale(original);
  }
});
