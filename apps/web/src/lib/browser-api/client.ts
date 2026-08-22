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
  const path = input instanceof URL ? input.href : typeof input === "string" ? input : input.url;
  return new URL(path, serverUrl).toString();
}

export function cvImageUrl(imageId: string, username?: string) {
  return requestUrl(
    username
      ? `/cv-images/${encodeURIComponent(username)}/${encodeURIComponent(imageId)}`
      : `/api/cv-images/${encodeURIComponent(imageId)}`,
  );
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

export async function uploadAvatar(file: File): Promise<string> {
  const response = await requestBrowser("/api/avatar", {
    body: file,
    headers: { "content-type": file.type },
    method: "PUT",
  });
  const result = (await response.json()) as { url: string };
  return result.url;
}

export async function removeAvatar(): Promise<void> {
  await requestBrowser("/api/avatar", { method: "DELETE" });
}

export async function uploadCvImage(file: File): Promise<string> {
  const response = await requestBrowser("/api/cv-images", {
    body: file,
    headers: { "content-type": file.type },
    method: "POST",
  });
  const result = (await response.json()) as { id: string };
  return result.id;
}

export async function removeCvImage(imageId: string): Promise<void> {
  await requestBrowser(`/api/cv-images/${encodeURIComponent(imageId)}`, { method: "DELETE" });
}

export async function exportAccountData(): Promise<Blob> {
  const response = await requestBrowser("/api/account/export");
  return response.blob();
}

export async function deleteAccount(): Promise<void> {
  await requestBrowser("/api/account", { method: "DELETE" });
}
