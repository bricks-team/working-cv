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

const fetchFn: FetchFunction = (params, variables) =>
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
        sink.next(json);
        sink.complete();
      })
      .catch((error) => {
        if (!controller.signal.aborted) sink.error(error);
      });
    return () => controller.abort();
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
    fetchQuery<T>(getCurrentEnvironment(), query, variables)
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
