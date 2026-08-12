const MAX_AVATAR_BYTES = 1024 * 1024;
const PUBLIC_AVATAR_CACHE_CONTROL = "public, max-age=3600, must-revalidate";
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function avatarObjectKey(userId: string) {
  return `avatars/${userId}`;
}

export function isSupportedAvatarContentType(contentType: string) {
  return SUPPORTED_IMAGE_TYPES.has(contentType);
}

export function matchesImageSignature(bytes: Uint8Array, contentType: string) {
  if (contentType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (contentType === "image/png") {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return signature.every((value, index) => bytes[index] === value);
  }
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

export function isManagedAvatarUrl(imageUrl: string, authOrigin: string) {
  try {
    const url = new URL(imageUrl);
    const auth = new URL(authOrigin);
    return url.origin === auth.origin && /^\/avatars\/[^/]+$/.test(url.pathname);
  } catch {
    return false;
  }
}

export function buildManagedAvatarUrl(
  authOrigin: string,
  userId: string,
  version = crypto.randomUUID(),
) {
  const avatarUrl = new URL(`/avatars/${encodeURIComponent(userId)}`, authOrigin);
  avatarUrl.searchParams.set("v", version);
  return avatarUrl.toString();
}

export { MAX_AVATAR_BYTES, PUBLIC_AVATAR_CACHE_CONTROL };
