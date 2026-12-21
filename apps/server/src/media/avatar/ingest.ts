import { isManagedAvatarUrl, isSupportedAvatarContentType, MAX_AVATAR_BYTES } from "./shared";
import { matchesImageSignature } from "~/media/image-signature";

import { readBoundedBytes } from "~/platform/http/request-body";

const ALLOWED_REMOTE_AVATAR_HOST_SUFFIXES = [
  "discordapp.com",
  "discord.com",
  "ggpht.com",
  "googleusercontent.com",
  "licdn.com",
  "linkedin.com",
  "twimg.com",
] as const;

interface IngestRemoteAvatarOptions {
  readonly authOrigin: string;
  readonly fetch?: typeof fetch;
  readonly imageUrl: string;
  readonly storeAvatar: (
    body: Uint8Array<ArrayBuffer>,
    contentType: string,
  ) => Promise<string | null>;
}

export function isAllowedRemoteAvatarUrl(imageUrl: string) {
  try {
    const { hostname, protocol } = new URL(imageUrl);
    if (protocol !== "http:" && protocol !== "https:") return false;
    const host = hostname.toLowerCase();
    return ALLOWED_REMOTE_AVATAR_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`),
    );
  } catch {
    return false;
  }
}

export async function ingestRemoteAvatar({
  authOrigin,
  fetch: fetchImpl = fetch,
  imageUrl,
  storeAvatar,
}: IngestRemoteAvatarOptions): Promise<string | null> {
  if (!imageUrl || isManagedAvatarUrl(imageUrl, authOrigin)) return null;
  if (!isAllowedRemoteAvatarUrl(imageUrl)) return null;

  const response = await fetchImpl(imageUrl, {
    headers: { accept: "image/jpeg,image/png,image/webp,image/*;q=0.8" },
    redirect: "follow",
  });
  try {
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type")?.split(";", 1)[0]?.trim();
    if (!contentType || !isSupportedAvatarContentType(contentType)) return null;

    const body = await readBoundedBytes(response, MAX_AVATAR_BYTES).catch(() => null);
    if (!body || !matchesImageSignature(body, contentType)) return null;
    return storeAvatar(body, contentType);
  } finally {
    if (!response.bodyUsed) await response.body?.cancel().catch(() => undefined);
  }
}
