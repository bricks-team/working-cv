import { constants } from "node:fs";
import { lstat, readFile, readdir, realpath, stat } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";

export function requiredArgument(name: string): string {
  const index = process.argv.indexOf(name);
  const value = index < 0 ? undefined : process.argv[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`Missing ${name}`);
  return resolve(value);
}

export async function readRecoveryAsset(directory: string, key: string) {
  if (
    isAbsolute(key) ||
    key.includes("\\") ||
    key.split("/").some((part) => !part || part === "." || part === "..")
  ) {
    throw new Error("Invalid recovery asset key");
  }
  const rootEntry = await lstat(directory);
  if (!rootEntry.isDirectory() || rootEntry.isSymbolicLink())
    throw new Error("Recovery archives must use regular directories");
  const root = await realpath(directory);
  const parts = key.split("/");
  await Promise.all(
    parts.map(async (_part, index) => {
      const entry = await lstat(resolve(root, ...parts.slice(0, index + 1)));
      if (
        entry.isSymbolicLink() ||
        (index === parts.length - 1 ? !entry.isFile() : !entry.isDirectory())
      ) {
        throw new Error("Recovery archives must contain regular files and directories only");
      }
    }),
  );
  const path = await realpath(resolve(root, key));
  const relativePath = relative(root, path);
  if (relativePath.startsWith("..") || isAbsolute(relativePath)) {
    throw new Error("Recovery asset escapes the archive directory");
  }
  return readFile(path, { flag: constants.O_RDONLY | constants.O_NOFOLLOW });
}

async function visitRecoveryDirectory(path: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(path, { withFileTypes: true });
  const keys = await Promise.all(
    entries.map(async (child) => {
      const key = prefix ? prefix + "/" + child.name : child.name;
      if (child.isDirectory()) return visitRecoveryDirectory(join(path, child.name), key);
      if (child.isFile()) return [key];
      throw new Error("Recovery archives must contain regular files and directories only");
    }),
  );
  return keys.flat();
}

export async function listRecoveryAssetKeys(directory: string): Promise<string[]> {
  const entry = await lstat(directory);
  if (!entry.isDirectory() || entry.isSymbolicLink())
    throw new Error("Recovery archives must use regular directories");
  return visitRecoveryDirectory(directory);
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
