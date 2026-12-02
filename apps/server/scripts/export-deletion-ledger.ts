import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { recoveryArguments } from "./lib/recovery-files";
import { deletionLedgerSchema } from "./lib/recovery-verification";

const prefix = "working-cv:account-deletion:";
const serverRoot = resolve(import.meta.dirname, "..");
const { output } = recoveryArguments("output");
function execute(args: string[]) {
  try {
    return execFileSync(
      "bun",
      [
        "--no-env-file",
        "--silent",
        "run",
        "wrangler",
        "kv",
        "key",
        ...args,
        "--binding",
        "OAUTH_KV",
        "--remote",
      ],
      {
        cwd: serverRoot,
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
  } catch {
    throw new Error(
      "Unable to read the complete remote deletion ledger; do not use a partial archive",
    );
  }
}
const keys = z
  .array(z.object({ name: z.string().startsWith(prefix) }))
  .parse(JSON.parse(execute(["list", "--prefix", prefix])));
const ledger = deletionLedgerSchema.parse(
  keys.map(({ name }) => ({
    userIdHash: name.slice(prefix.length),
    deletedAt: execute(["get", name, "--text"]).trim(),
  })),
);
await writeFile(output, JSON.stringify(ledger, null, 2) + "\n", { flag: "wx", mode: 0o600 });
console.log(`Deletion ledger recorded (${ledger.length} entries).`);
