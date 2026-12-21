const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isCvImageObjectKey(userId: string, imageId: string, objectKey: string): boolean {
  if (!userId || /[\\/]/.test(userId) || userId === "." || userId === ".." || !uuid.test(imageId))
    return false;
  const prefix = "cv-images/" + userId + "/" + imageId + ".";
  if (!objectKey.startsWith(prefix) || !objectKey.endsWith(".webp")) return false;
  return uuid.test(objectKey.slice(prefix.length, -5));
}
