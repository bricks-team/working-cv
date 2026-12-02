const MAX_AVATAR_BYTES = 1024 * 1024;
const PUBLIC_AVATAR_CACHE_CONTROL = "public, max-age=0, must-revalidate";
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const GENERATION = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function validOwner(userId: string) {
  return Boolean(userId) && !/[\\/]/.test(userId) && userId !== "." && userId !== "..";
}

export function avatarObjectKey(userId: string, generation: string) {
  if (!validOwner(userId) || !GENERATION.test(generation)) throw new Error("Invalid avatar key");
  return `avatars/${userId}/${generation}`;
}

export function parseAvatarObjectKey(key: string): { userId: string; generation: string } | null {
  const [prefix, userId, generation, extra] = key.split("/");
  return prefix === "avatars" &&
    userId &&
    validOwner(userId) &&
    generation &&
    GENERATION.test(generation) &&
    extra === undefined
    ? { userId, generation }
    : null;
}

export function avatarOwnerFromPath(pathname: string): string | null {
  const owner = /^\/avatars\/(?<owner>[^/]+)$/.exec(pathname)?.groups?.owner;
  if (!owner) return null;
  try {
    return decodeURIComponent(owner);
  } catch {
    return null;
  }
}

export function avatarObjectKeyFromUrl(imageUrl: string, userId: string): string | null {
  try {
    const url = new URL(imageUrl);
    const generation = url.searchParams.get("v");
    if (
      !validOwner(userId) ||
      !["http:", "https:"].includes(url.protocol) ||
      url.hash ||
      url.username ||
      url.password ||
      url.pathname !== `/avatars/${encodeURIComponent(userId)}` ||
      [...url.searchParams].length !== 1 ||
      !generation ||
      !GENERATION.test(generation)
    )
      return null;
    return avatarObjectKey(userId, generation);
  } catch {
    return null;
  }
}

export function getManagedAvatarObjectKey(
  image: string | null,
  userId: string,
  authOrigin: string,
): string | null {
  if (!image) return null;
  const url = new URL(image);
  if (url.origin !== new URL(authOrigin).origin) return null;
  const key = avatarObjectKeyFromUrl(image, userId);
  if (!key) throw new Error("Invalid managed avatar reference");
  return key;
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
    const owner = avatarOwnerFromPath(url.pathname);
    return url.origin === auth.origin && Boolean(owner && avatarObjectKeyFromUrl(imageUrl, owner));
  } catch {
    return false;
  }
}

export function buildManagedAvatarUrl(authOrigin: string, userId: string, version: string) {
  avatarObjectKey(userId, version);
  const avatarUrl = new URL(`/avatars/${encodeURIComponent(userId)}`, authOrigin);
  avatarUrl.searchParams.set("v", version);
  return avatarUrl.toString();
}

export { MAX_AVATAR_BYTES, PUBLIC_AVATAR_CACHE_CONTROL };
