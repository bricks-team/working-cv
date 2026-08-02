import { parseWebEnv } from "~/constants/env-schema";

const MAX_ERROR_BODY_LENGTH = 1024;
const PRODUCTION_SERVER_URL = "https://api.working.cv";

export interface ServerSession {
  session?: { id?: string };
  user: {
    id: string;
    image?: string | null;
    name?: string | null;
    username?: string | null;
  };
}

export interface ServerGraphQLResponse<TData> {
  data?: TData;
  errors?: { message?: string }[];
}

export class BrowserApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "BrowserApiError";
    this.status = status;
  }
}

export function resolveBrowserApi(env: Record<string, unknown> = import.meta.env) {
  const serverUrl = env.VITE_SERVER_URL ?? (env.DEV === true ? undefined : PRODUCTION_SERVER_URL);
  return { serverUrl: parseWebEnv({ SERVER_URL: serverUrl }).SERVER_URL };
}

function requestUrl(input: RequestInfo | URL): string {
  const { serverUrl } = resolveBrowserApi();
  return new URL(input instanceof URL ? input.href : input.toString(), serverUrl).toString();
}

export async function requestBrowser(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetch(requestUrl(input), {
    ...init,
    credentials: "include",
  });
  if (response.ok) {
    return response;
  }
  const body = (await response.text()).slice(0, MAX_ERROR_BODY_LENGTH);
  throw new BrowserApiError(
    response.status,
    body || `Server request failed with status ${response.status}`,
  );
}

export async function getSession(): Promise<ServerSession | null> {
  const response = await requestBrowser("/api/auth/get-session");
  return (await response.json()) as ServerSession | null;
}

export async function requestGraphQL<TData>(
  query: string,
  variables: Record<string, unknown>,
): Promise<ServerGraphQLResponse<TData>> {
  const response = await requestBrowser("/api/graphql", {
    body: JSON.stringify({ query, variables }),
    headers: { "content-type": "application/json" },
    method: "POST",
  });
  return (await response.json()) as ServerGraphQLResponse<TData>;
}
