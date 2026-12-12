import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getLocale, overwriteGetLocale } from "../apps/web/src/paraglide/runtime.js";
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
