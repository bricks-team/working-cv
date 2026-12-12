import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { setImmediate } from "node:timers/promises";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { createEmptyCvDocument } from "@working-cv/cv-document";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RelayEnvironmentProvider } from "react-relay";
import { createOperationDescriptor } from "relay-runtime";
import { useCvMutations } from "../apps/web/src/hooks/use-cv-mutations.ts";
import {
  documentSaveKey,
  EditorChangesProvider,
  useLeaveGuard,
  useTrackWork,
} from "../apps/web/src/routes/dashboard/-components/editor-changes.tsx";
import dashboardQuery from "../apps/web/src/__generated__/DashboardQuery.graphql.ts";
import publicQuery from "../apps/web/src/__generated__/PublicCvRouteQuery.graphql.ts";
import shareQuery from "../apps/web/src/__generated__/ShareLinkCvRouteQuery.graphql.ts";
import {
  createEnvironment,
  fetchRouteQuery,
  getCurrentEnvironment,
} from "../apps/web/src/lib/relay/environment.ts";
import { Route as publicRoute } from "../apps/web/src/routes/$username.tsx";
import { Route as workspaceRoute } from "../apps/web/src/routes/_workspace.tsx";
import { Route as shareRoute } from "../apps/web/src/routes/s.$token.tsx";

const originalFetch = globalThis.fetch;
const previousOrigin = process.env.VITE_SERVER_URL;

beforeEach(() => {
  process.env.VITE_SERVER_URL = "http://127.0.0.1:8787";
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (previousOrigin === undefined) delete process.env.VITE_SERVER_URL;
  else process.env.VITE_SERVER_URL = previousOrigin;
});

await test("server requests do not share a Relay store", () => {
  assert.notEqual(getCurrentEnvironment().getStore(), getCurrentEnvironment().getStore());
});

await test("a fresh workspace cannot read the previous viewer's resume", () => {
  const previous = createEnvironment();
  const { fragment } = createOperationDescriptor(dashboardQuery, {});
  previous.commitUpdate((store) => {
    store
      .getRoot()
      .setLinkedRecord(
        store.create("owner", "Cv").setValue("personal", "publicationResumeId"),
        "viewer",
      );
  });
  assert.equal(previous.lookup(fragment).data.viewer.publicationResumeId, "personal");
  assert.equal(createEnvironment().lookup(fragment).data.viewer, undefined);
});

await test("reorder and delete block leaving through save, publication and overlapping work", async () => {
  const requests = [];
  globalThis.fetch = (_, init) => {
    const request = Promise.withResolvers();
    requests.push({ ...request, ...JSON.parse(init.body).variables });
    return request.promise;
  };
  const editor = Promise.withResolvers();
  let deletion, saved;
  function Editor() {
    const canLeave = useLeaveGuard();
    const upload = useTrackWork("saving:project");
    const actions = useCvMutations({
      document: {
        ...createEmptyCvDocument(),
        projects: ["a", "b"].map((id) => ({ id, title: id, showInCv: true })),
        projectOrder: ["a", "b"],
      },
      documentRevision: 2,
      documentConflict: false,
      published: true,
      shareToken: "token",
      publicUrlEnabled: false,
      onSavingChange: useTrackWork(documentSaveKey),
      onRequestDelete: (request) => {
        deletion = request;
      },
      setDocument: (document, revision) => {
        saved = { document, revision };
      },
    });
    editor.resolve({ actions, canLeave, upload });
    return null;
  }
  renderToStaticMarkup(
    createElement(
      RouterContextProvider,
      { router: createRouter({ routeTree: createRootRoute(), history: createMemoryHistory() }) },
      createElement(
        RelayEnvironmentProvider,
        { environment: createEnvironment() },
        createElement(EditorChangesProvider, null, createElement(Editor)),
      ),
    ),
  );
  const { actions, canLeave, upload } = await editor.promise;
  const reorder = actions.reorder("projects", ["b", "a"]);
  assert.equal(canLeave(), false);
  assert.equal((await actions.saveProfile({ displayName: "Busy" })).draftSaved, false);
  assert.equal(canLeave(), false);
  assert.equal(requests.length, 1);
  requests[0].reject(new Error("Unavailable"));
  assert.equal((await reorder).draftSaved, false);
  assert.equal(saved, undefined);
  assert.equal(canLeave(), true);

  actions.requestDeleteProject("a");
  const deleted = deletion.confirm();
  assert.equal(canLeave(), false);
  assert.equal(requests[1].input.expectedRevision, 2);
  const document = { payload: requests[1].input.payload, revision: 3, version: 1 };
  requests[1].resolve(Response.json({ data: { saveDocument: { id: "owner", document } } }));
  await setImmediate();
  assert.equal(saved.revision, 3);
  assert.deepEqual(saved.document.projectOrder, ["b"]);
  assert.equal(requests[2].input.expectedRevision, 3);
  assert.equal(canLeave(), false);
  upload(true);
  requests[2].reject(new Error("Publication unavailable"));
  assert.deepEqual(await deleted, { draftSaved: true, publicationSynced: false });
  assert.equal(canLeave(), false);
  upload(false);
  assert.equal(canLeave(), true);
});

await test("cancelling a route query aborts its pending GraphQL request", async () => {
  const route = new AbortController();
  const reason = new DOMException("Navigation ended", "AbortError");
  const requestStarted = Promise.withResolvers();
  globalThis.fetch = (input, init) => {
    const request = new Request(input, init);
    requestStarted.resolve(request);
    return new Promise((_, reject) => {
      request.signal.addEventListener("abort", () => reject(request.signal.reason), { once: true });
    });
  };

  try {
    const result = fetchRouteQuery(dashboardQuery, {}, route.signal);
    const request = await Promise.race([requestStarted.promise, result]);
    assert.equal(new URL(request.url).pathname, "/api/graphql");
    assert.equal(request.signal.aborted, false);
    route.abort(reason);
    await assert.rejects(result, (error) => error === reason);
    assert.equal(request.signal.aborted, true);
  } finally {
    route.abort();
  }
});

await test("subsequent reads use the new response and expose GraphQL errors", async () => {
  const network = getCurrentEnvironment().getNetwork();
  const read = () => network.execute(dashboardQuery.params, {}, {}).toPromise();
  let response = { data: { viewer: { username: "before" } } };
  globalThis.fetch = async () => Response.json(response);
  assert.deepEqual(await read(), response);
  response = { data: { viewer: { username: "after" } } };
  assert.deepEqual(await read(), response);
  response = { errors: [{ message: "Unauthorized" }] };
  assert.deepEqual(await read(), response);
});

async function checkPublicRead(field, query, variables) {
  const signal = new AbortController().signal;
  const read = () => fetchRouteQuery(query, variables, signal);
  const missing = { [field]: null };
  let response = { data: missing };
  globalThis.fetch = async () => Response.json(response);
  assert.deepEqual(await read(), missing);

  response = { data: missing, errors: [{ message: "Unavailable", path: [field] }] };
  await assert.rejects(read());
  response = { data: missing, errors: [{ message: "Unavailable" }] };
  await assert.rejects(read());
  const unpublished = {
    [field]: { id: "cv", username: "owner", avatarUrl: null, publicSnapshot: null },
  };
  response = { data: unpublished };
  assert.equal((await read())[field].publicSnapshot, null);
  response = {
    data: unpublished,
    errors: [{ message: "Unavailable", path: [field, "publicSnapshot", "payload"] }],
  };
  await assert.rejects(read());
  response = { errors: [{ message: "Unauthorized" }] };
  await assert.rejects(read());
}

await test("cvByUsername distinguishes an absent CV from field and request errors", () =>
  checkPublicRead("cvByUsername", publicQuery, { username: "owner" }));
await test("cvByShareToken distinguishes an absent CV from field and request errors", () =>
  checkPublicRead("cvByShareToken", shareQuery, { token: "abcdefghijklmnopqrstuv" }));

async function checkReentry(route) {
  const root = createRootRoute();
  let revision = 0;
  const router = createRouter({
    isServer: false,
    origin: process.env.VITE_SERVER_URL,
    history: createMemoryHistory({ initialEntries: ["/view"] }),
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: "/" }),
      createRoute({
        getParentRoute: () => root,
        path: "/view",
        shouldReload: route.options.shouldReload,
        loader: { ...route.options.loader, handler: () => setImmediate(++revision) },
      }),
    ]),
  });
  await router.load();
  assert.equal(router.state.matches.at(-1).loaderData, 1);
  await router.navigate({ to: "/" });
  await router.navigate({ to: "/view" });
  assert.equal(router.state.matches.at(-1).loaderData, 2);
}

await test("workspace re-entry waits for fresh loader data", () => checkReentry(workspaceRoute));
await test("public CV re-entry waits for fresh loader data", () => checkReentry(publicRoute));
await test("shared CV re-entry waits for fresh loader data", () => checkReentry(shareRoute));
