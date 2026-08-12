import {
  avatarObjectKey,
  buildManagedAvatarUrl,
  isManagedAvatarUrl,
  isSupportedAvatarContentType,
  matchesImageSignature,
  MAX_AVATAR_BYTES,
  PUBLIC_AVATAR_CACHE_CONTROL,
} from "./avatar-shared";

const ALLOWED_REMOTE_AVATAR_HOST_SUFFIXES = [
  "discordapp.com",
  "discord.com",
  "ggpht.com",
  "googleusercontent.com",
  "licdn.com",
  "linkedin.com",
  "twimg.com",
] as const;

export interface IngestRemoteAvatarOptions {
  readonly authOrigin: string;
  readonly bucket: Pick<R2Bucket, "put">;
  readonly fetch?: typeof fetch;
  readonly imageUrl: string;
  readonly updateAvatarUrl?: (userId: string, avatarUrl: string) => Promise<void>;
  readonly userId: string;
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
  bucket,
  fetch: fetchImpl = fetch,
  imageUrl,
  updateAvatarUrl,
  userId,
}: IngestRemoteAvatarOptions): Promise<string | null> {
  if (!imageUrl || isManagedAvatarUrl(imageUrl, authOrigin)) return null;
  if (!isAllowedRemoteAvatarUrl(imageUrl)) return null;

  const response = await fetchImpl(imageUrl, {
    headers: { accept: "image/jpeg,image/png,image/webp,image/*;q=0.8" },
    redirect: "follow",
  });
  if (!response.ok) return null;

  const contentType = response.headers.get("content-type")?.split(";", 1)[0]?.trim();
  if (!contentType || !isSupportedAvatarContentType(contentType)) return null;

  const body = await response.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > MAX_AVATAR_BYTES) return null;
  if (!matchesImageSignature(new Uint8Array(body), contentType)) return null;

  const managedUrl = buildManagedAvatarUrl(authOrigin, userId);
  await bucket.put(avatarObjectKey(userId), body, {
    httpMetadata: {
      cacheControl: PUBLIC_AVATAR_CACHE_CONTROL,
      contentType,
    },
  });
  await updateAvatarUrl?.(userId, managedUrl);
  return managedUrl;
}
