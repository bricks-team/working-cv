import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { getLocale, overwriteGetLocale } from "../apps/web/src/paraglide/runtime.js";
import { CvView } from "../apps/web/src/components/cv-view.tsx";
import { DashboardPreviewTools } from "../apps/web/src/routes/dashboard/-components/dashboard-preview-tools.tsx";
import { DashboardPanelSkeleton } from "../apps/web/src/routes/dashboard/-components/dashboard-skeleton.tsx";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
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

await test("public-link-labels", () => {
  const original = getLocale;
  try {
    overwriteGetLocale(() => "en");
    const markup = renderToStaticMarkup(
      createElement(CvView, {
        username: "owner",
        positions: [],
        projects: [],
        profile: {
          displayName: "Owner",
          website: "https://www.example.test/",
          links: [
            { label: "Portfolio", url: "https://example.test/folio" },
            { label: "Blog", url: "https://blog.test/posts" },
            { label: "Code", url: "https://code.test/first" },
            { label: "Code", url: "https://code.test/second" },
          ],
        },
      }),
    );
    assert.ok(markup.includes(">Portfolio<"));
    assert.ok(markup.includes(">blog.test<"));
    assert.ok(markup.includes(">code.test/first<"));
    assert.ok(markup.includes(">code.test/second<"));
    assert.ok(markup.includes('href="https://example.test/folio"'));
  } finally {
    overwriteGetLocale(original);
  }
});
