import { readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";

export function requiredArgument(name: string): string {
  const index = process.argv.indexOf(name);
  const value = index < 0 ? undefined : process.argv[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`Missing ${name}`);
  return resolve(value);
}

export async function readRecoveryAsset(directory: string, key: string) {
  const root = await realpath(directory);
  const path = await realpath(resolve(root, key));
  const relativePath = relative(root, path);
  if (relativePath.startsWith("..") || isAbsolute(relativePath)) {
    throw new Error("Recovery asset escapes the archive directory");
  }
  return readFile(path);
}

export async function assertStandaloneDatabase(path: string) {
  const wal = await stat(`${path}-wal`).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (wal && wal.size > 0)
    throw new Error(
      "Checkpoint and close the recovery database before archiving its standalone file",
    );
}
