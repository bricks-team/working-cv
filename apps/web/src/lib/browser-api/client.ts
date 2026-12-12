import { parseWebEnv } from "~/constants/env-schema";

const MAX_ERROR_BODY_LENGTH = 1024;

export interface ServerSession {
  legalAccepted: boolean;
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

export class AvatarConflictError extends BrowserApiError {
  readonly avatarUrl: string | null;

  constructor(avatarUrl: string | null) {
    super(409, "Avatar changed");
    this.name = "AvatarConflictError";
    this.avatarUrl = avatarUrl;
  }
}

export function resolveBrowserApi(env: Record<string, unknown> = import.meta.env) {
  return { serverUrl: parseWebEnv(env).VITE_SERVER_URL };
}

function requestUrl(input: RequestInfo | URL): string {
  const { serverUrl } = resolveBrowserApi();
  if (input instanceof URL) return new URL(input.href, serverUrl).toString();
  const path = typeof input === "string" ? input : input.url;
  return new URL(path, serverUrl).toString();
}

export function cvImageUrl(imageId: string, username?: string, shareToken?: string) {
  if (shareToken)
    return requestUrl(
      `/cv-images/shared/${encodeURIComponent(shareToken)}/${encodeURIComponent(imageId)}`,
    );
  if (username)
    return requestUrl(`/cv-images/${encodeURIComponent(username)}/${encodeURIComponent(imageId)}`);
  return requestUrl(`/api/cv-images/${encodeURIComponent(imageId)}`);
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
  if (input === "/api/avatar" && response.status === 409) {
    const { url } = (await response.json()) as { url: string | null };
    throw new AvatarConflictError(url);
  }
  const body = (await response.text()).slice(0, MAX_ERROR_BODY_LENGTH);
  throw new BrowserApiError(
    response.status,
    body || `Server request failed with status ${response.status}`,
  );
}

export async function updateAvatar(expectedAvatarUrl: string | undefined, file: File | null) {
  const headers = new Headers({
    "x-expected-avatar":
      expectedAvatarUrl === undefined ? "none" : encodeURIComponent(expectedAvatarUrl),
  });
  if (file) headers.set("content-type", file.type);
  const response = await requestBrowser("/api/avatar", {
    body: file,
    headers,
    method: file ? "PUT" : "DELETE",
  });
  if (!file) return undefined;
  const result = (await response.json()) as { url: string };
  return result.url;
}

export async function uploadCvImage(imageId: string, file: File): Promise<void> {
  await requestBrowser(`/api/cv-images/${encodeURIComponent(imageId)}`, {
    body: file,
    headers: { "content-type": file.type },
    method: "PUT",
  });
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
