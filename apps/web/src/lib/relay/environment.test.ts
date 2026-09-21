import { afterEach, expect, it, vi } from "vitest";
import { fetchQuery } from "relay-runtime";
import InsightsRouteQueryRequest from "~/__generated__/InsightsRouteQuery.graphql";
import type { InsightsRouteQuery } from "~/__generated__/InsightsRouteQuery.graphql";
import { requestBrowser } from "~/lib/browser-api/client";
import { getCurrentEnvironment } from "./environment";
vi.mock("~/lib/browser-api/client", () => ({ requestBrowser: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
it("never shares authenticated response-cache entries between server requests", async () => {
  vi.stubGlobal("window", undefined);
  vi.mocked(requestBrowser).mockImplementation(async () =>
    Response.json({ data: { viewer: null } }),
  );
  const first = getCurrentEnvironment();
  const second = getCurrentEnvironment();
  const variables = { hours: 24, from: null, to: null };
  await fetchQuery<InsightsRouteQuery>(first, InsightsRouteQueryRequest, variables, {
    networkCacheConfig: { force: false },
  }).toPromise();
  await fetchQuery<InsightsRouteQuery>(second, InsightsRouteQueryRequest, variables, {
    networkCacheConfig: { force: false },
  }).toPromise();
  expect(requestBrowser).toHaveBeenCalledTimes(2);
});
it("bypasses a browser response-cache entry when a refresh is forced", async () => {
  vi.mocked(requestBrowser).mockImplementation(async () =>
    Response.json({ data: { viewer: null } }),
  );
  const environment = getCurrentEnvironment();
  const variables = { hours: 23, from: null, to: null };
  await fetchQuery<InsightsRouteQuery>(environment, InsightsRouteQueryRequest, variables, {
    networkCacheConfig: { force: false },
  }).toPromise();
  await fetchQuery<InsightsRouteQuery>(environment, InsightsRouteQueryRequest, variables, {
    networkCacheConfig: { force: true },
  }).toPromise();
  expect(requestBrowser).toHaveBeenCalledTimes(2);
});
