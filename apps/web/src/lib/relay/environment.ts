import {
  Environment,
  type FetchFunction,
  type GraphQLResponse,
  Network,
  Observable,
  QueryResponseCache,
  RecordSource,
  Store,
} from "relay-runtime";
import { requestBrowser } from "~/lib/browser-api/client";

const CACHE_TTL = 5 * 1000;

const responseCache = new QueryResponseCache({
  size: 100,
  ttl: CACHE_TTL,
});

function cacheKey(params: { id?: string | null; cacheID?: string }) {
  return params.id ?? params.cacheID ?? null;
}

const fetchFn: FetchFunction = (params, variables, cacheConfig) =>
  Observable.create((sink) => {
    const isQuery = params.operationKind === "query";
    const cacheable = isQuery && typeof window !== "undefined";
    const key = cacheKey(params);

    if (cacheable && key && !cacheConfig.force) {
      const cached = responseCache.get(key, variables);
      if (cached) {
        sink.next(cached);
        sink.complete();
        return;
      }
    }

    requestBrowser("/api/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query: params.text, variables }),
    })
      .then((response) => response.json() as Promise<GraphQLResponse>)
      .then((json) => {
        if (cacheable && key) {
          responseCache.set(key, variables, json);
        }
        sink.next(json);
        sink.complete();
      })
      .catch((error) => sink.error(error));
  });

function createEnvironment() {
  return new Environment({
    network: Network.create(fetchFn),
    store: new Store(new RecordSource()),
    isServer: typeof window === "undefined",
  });
}

let clientEnvironment: Environment | undefined;

export function getCurrentEnvironment() {
  if (typeof window === "undefined") {
    return createEnvironment();
  }
  clientEnvironment ??= createEnvironment();
  return clientEnvironment;
}
