import { afterEach, expect, it, vi } from "vitest";
import { commitMutation, fetchQuery } from "relay-runtime";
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

it("does not replay a pre-mutation response over a normalized mutation result", async () => {
  const { default: query } = await import("~/__generated__/DashboardQuery.graphql");
  const { default: mutation } = await import("~/__generated__/useCvMutationsSaveMutation.graphql");
  const document = (revision: number) => ({ payload: "{}", version: 1, revision });
  const viewer = (revision: number) => ({
    id: "cache-owner",
    preferredLocale: "auto",
    shareToken: null,
    publicSnapshot: null,
    document: document(revision),
  });
  vi.mocked(requestBrowser)
    .mockResolvedValueOnce(Response.json({ data: { viewer: viewer(1) } }))
    .mockResolvedValueOnce(
      Response.json({ data: { saveDocument: { id: "cache-owner", document: document(2) } } }),
    )
    .mockResolvedValueOnce(Response.json({ data: { viewer: viewer(2) } }));
  const environment = getCurrentEnvironment();
  const options = { networkCacheConfig: { force: false } };
  await fetchQuery(environment, query, {}, options).toPromise();
  await new Promise<void>((resolve, reject) =>
    commitMutation(environment, {
      mutation,
      variables: { input: { payload: "{}", version: 1, expectedRevision: 1 } },
      onCompleted: () => resolve(),
      onError: reject,
    }),
  );
  await fetchQuery(environment, query, {}, options).toPromise();
  expect(requestBrowser).toHaveBeenCalledTimes(3);
  expect(environment.getStore().getSource().get("client:cache-owner:document")?.revision).toBe(2);
});

it("aborts the HTTP request when Relay cancels an operation", () => {
  vi.mocked(requestBrowser).mockReturnValue(new Promise(() => undefined));
  const subscription = fetchQuery(getCurrentEnvironment(), InsightsRouteQueryRequest, {
    hours: 22,
  }).subscribe({});
  const signal = vi.mocked(requestBrowser).mock.calls[0]?.[1]?.signal;
  expect(signal?.aborted).toBe(false);
  subscription.unsubscribe();
  expect(signal?.aborted).toBe(true);
});
