import { constants } from "node:fs";
import { lstat, readFile, readdir, realpath, stat } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export function recoveryArguments<Name extends string>(...names: Name[]): Record<Name, string> {
  const { values } = parseArgs({
    options: Object.fromEntries(
      names.map((name) => [name, { type: "string", multiple: true } as const]),
    ),
  });
  return Object.fromEntries(
    names.map((name) => {
      const valuesForName = values[name];
      if (valuesForName?.length !== 1 || !valuesForName[0])
        throw new Error(`Pass --${name} once with a value`);
      return [name, valuesForName[0]];
    }),
  ) as Record<Name, string>;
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

export async function openRecoveryDatabase(path: string) {
  const [wal, journal] = await Promise.all(
    ["-wal", "-journal"].map((suffix) =>
      stat(path + suffix).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return null;
        throw error;
      }),
    ),
  );
  if (wal && wal.size > 0)
    throw new Error(
      "Checkpoint and close the recovery database before archiving its standalone file",
    );
  const url = pathToFileURL(path);
  if (!journal?.size) url.searchParams.set("immutable", "1");
  return new DatabaseSync(url.href, { readOnly: true });
}
