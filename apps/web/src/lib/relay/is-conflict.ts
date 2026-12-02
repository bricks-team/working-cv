export function isConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("extensions" in error)) return false;
  const extensions = error.extensions;
  return (
    typeof extensions === "object" &&
    extensions !== null &&
    "code" in extensions &&
    extensions.code === "CONFLICT"
  );
}
