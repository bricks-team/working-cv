import {
  Environment,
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
