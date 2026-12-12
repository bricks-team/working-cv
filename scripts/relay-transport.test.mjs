import assert from "node:assert/strict";
import { test } from "node:test";
import dashboardQuery from "../apps/web/src/__generated__/DashboardQuery.graphql.ts";
import { fetchRouteQuery, getCurrentEnvironment } from "../apps/web/src/lib/relay/environment.ts";

await test("server requests do not share a Relay store", () => {
  assert.notEqual(getCurrentEnvironment().getStore(), getCurrentEnvironment().getStore());
});

await test("cancelling a route query aborts its pending GraphQL request", async () => {
  const originalFetch = globalThis.fetch;
  const previousOrigin = process.env.VITE_SERVER_URL;
  const route = new AbortController();
  const reason = new DOMException("Navigation ended", "AbortError");
  const requestStarted = Promise.withResolvers();
  process.env.VITE_SERVER_URL = "http://127.0.0.1:8787";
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
    globalThis.fetch = originalFetch;
    if (previousOrigin === undefined) delete process.env.VITE_SERVER_URL;
    else process.env.VITE_SERVER_URL = previousOrigin;
  }
});

await test("subsequent reads use the new response and expose GraphQL errors", async () => {
  const originalFetch = globalThis.fetch;
  const previousOrigin = process.env.VITE_SERVER_URL;
  process.env.VITE_SERVER_URL = "http://127.0.0.1:8787";
  try {
    const network = getCurrentEnvironment().getNetwork();
    const read = () => network.execute(dashboardQuery.params, {}, {}).toPromise();
    let response = { data: { viewer: { username: "before" } } };
    globalThis.fetch = async () => Response.json(response);
    assert.deepEqual(await read(), response);
    response = { data: { viewer: { username: "after" } } };
    assert.deepEqual(await read(), response);
    response = { errors: [{ message: "Unauthorized" }] };
    assert.deepEqual(await read(), response);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousOrigin === undefined) delete process.env.VITE_SERVER_URL;
    else process.env.VITE_SERVER_URL = previousOrigin;
  }
});
