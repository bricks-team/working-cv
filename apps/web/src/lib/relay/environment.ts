import {
  Environment,
  fetchQuery,
  type GraphQLTaggedNode,
  type OperationType,
  type Subscription,
  type FetchFunction,
  type GraphQLResponse,
  Network,
  Observable,
  RecordSource,
  Store,
} from "relay-runtime";
import { requestBrowser } from "~/lib/browser-api/client";

const fetchFn: FetchFunction = (params, variables, { metadata }) =>
  Observable.create((sink) => {
    const controller = new AbortController();
    requestBrowser("/api/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/graphql-response+json, application/json",
      },
      body: JSON.stringify({ query: params.text, variables }),
      signal: controller.signal,
    })
      .then((response) => response.json() as Promise<GraphQLResponse>)
      .then((json) => {
        if (
          metadata?.rejectUnscopedErrors &&
          "errors" in json &&
          json.data != null &&
          json.errors?.some(({ path }) => !path?.length)
        ) {
          throw new Error("GraphQL returned partial data with an error missing its field path");
        }
        sink.next(json);
        sink.complete();
      })
      .catch((error) => {
        if (!controller.signal.aborted) sink.error(error);
      });
    return () => controller.abort();
  });

export function createEnvironment() {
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

export function fetchRouteQuery<T extends OperationType>(
  query: GraphQLTaggedNode,
  variables: T["variables"],
  signal: AbortSignal,
) {
  return new Promise<T["response"] | undefined>((resolve, reject) => {
    signal.throwIfAborted();
    let subscription: Subscription;
    const abort = () => {
      subscription.unsubscribe();
      reject(signal.reason);
    };
    fetchQuery<T>(getCurrentEnvironment(), query, variables, {
      networkCacheConfig: { metadata: { rejectUnscopedErrors: true } },
    })
      .finally(() => signal.removeEventListener("abort", abort))
      .subscribe({
        start(active) {
          subscription = active;
          signal.addEventListener("abort", abort, { once: true });
        },
        next: resolve,
        error: reject,
        complete: () => resolve(undefined),
      });
  });
}
