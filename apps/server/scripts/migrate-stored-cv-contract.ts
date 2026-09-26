import { execFileSync } from "node:child_process";
import { createReadStream } from "node:fs";
import { mkdtemp, open, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { createCvDocumentCipher, type CvDocumentCipher } from "../src/cv-document-crypto";
import {
  applyStoredCvMigration,
  contractMigrationCompareAndSwapSql,
  contractMigrationCompareAndSwapQuery,
  contractMigrationSelectSql,
  contractMigrationSelectQuery,
  contractMigrationTargets,
  prepareStoredCvMigration,
  type ContractMigrationPlan,
  type StoredContractDocument,
} from "./lib/migrate-cv-contract";

import { createRemoteD1Query } from "./lib/remote-d1-query";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

async function main() {
  const args = process.argv.slice(2);
  const remote = args.includes("--remote");
  const local = args.includes("--local");
  const apply = args.includes("--apply");
  const publicOnly = args.includes("--public-only");
  const known = new Set([
    "--remote",
    "--local",
    "--apply",
    "--public-only",
    "--persist-to",
    "--env-file",
  ]);
  const options = new Map<string, string>();
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index];
    if (!option || !known.has(option) || options.has(option))
      throw new Error("Invalid migration arguments");
    const value = option === "--persist-to" || option === "--env-file" ? args[++index] : "true";
    if (!value || value.startsWith("--")) throw new Error("Invalid migration arguments");
    options.set(option, value);
  }
  const persistTo = options.get("--persist-to");
  if (remote === local || (remote && persistTo)) throw new Error("Invalid migration target");
  const envFile = options.get("--env-file");
  if (envFile) process.loadEnvFile(resolve(serverRoot, envFile));
  const keys = Object.fromEntries(
    Array.from({ length: 8 }, (_, index) => [
      `v${index + 1}`,
      process.env[`CV_DOCUMENT_KEY_V${index + 1}`],
    ]),
  );
  const cipher = publicOnly
    ? undefined
    : await createCvDocumentCipher({
        activeKeyId: process.env.CV_DOCUMENT_ACTIVE_KEY_ID ?? "",
        keys,
      });
  const encryptors = new Map<string, Promise<CvDocumentCipher>>();
  const childEnv = { ...process.env };
  delete childEnv.CV_DOCUMENT_ACTIVE_KEY_ID;
  for (let version = 1; version <= 8; version += 1) delete childEnv[`CV_DOCUMENT_KEY_V${version}`];
  const remoteQuery = remote ? await createRemoteD1Query({ serverRoot, env: childEnv }) : null;
  const directory = await mkdtemp(resolve(tmpdir(), "working-cv-contract-"));
  const queryPath = resolve(directory, "query.sql");
  const planPath = resolve(directory, "plan.jsonl");
  const plan = await open(planPath, "wx", 0o600);
  async function execute(query: string) {
    await writeFile(queryPath, query, { mode: 0o600 });
    const command = [
      "wrangler",
      "d1",
      "execute",
      "working-cv-db",
      "--local",
      "--file",
      queryPath,
      "--json",
    ];
    if (persistTo) command.push("--persist-to", persistTo);
    let output: string;
    try {
      output = execFileSync("yarn", command, {
        cwd: serverRoot,
        env: childEnv,
        encoding: "utf8",
        maxBuffer: 32 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch {
      throw new Error("D1 contract migration command failed");
    }
    const responses: unknown = JSON.parse(output);
    if (
      !Array.isArray(responses) ||
      !responses.every(
        (response) =>
          response &&
          typeof response === "object" &&
          response.success === true &&
          Array.isArray(response.results),
      )
    )
      throw new Error("D1 contract migration response is invalid");
    return responses.flatMap((response: { results: unknown[] }) => response.results);
  }
  async function* plans(): AsyncGenerator<ContractMigrationPlan> {
    const lines = createInterface({ input: createReadStream(planPath), crlfDelay: Infinity });
    try {
      for await (const line of lines) yield JSON.parse(line) as ContractMigrationPlan;
    } finally {
      lines.close();
    }
  }
  const targets = contractMigrationTargets.filter((target) => !publicOnly || !target.encrypted);
  const list = async (target: (typeof targets)[number], cursor: string) => {
    const query = contractMigrationSelectQuery(target, cursor);
    const rows = remoteQuery
      ? await remoteQuery(query.sql, query.params)
      : await execute(contractMigrationSelectSql(target, cursor));
    if (
      !rows.every(
        (row) =>
          row &&
          typeof row === "object" &&
          "id" in row &&
          typeof row.id === "string" &&
          "userId" in row &&
          typeof row.userId === "string" &&
          "payload" in row &&
          typeof row.payload === "string" &&
          "version" in row &&
          row.version === 1 &&
          "revision" in row &&
          (row.revision === null || typeof row.revision === "number"),
      )
    )
      throw new Error("D1 contract migration row is invalid");
    return rows as StoredContractDocument[];
  };
  const migrationCipher = cipher
    ? {
        decrypt: (payload: string, userId: string, version: number) =>
          cipher.decrypt(payload, userId, version),
        encrypt: async (payload: string, userId: string, version: number, keyId: string) => {
          let encryptor = encryptors.get(keyId);
          if (!encryptor) {
            encryptor = createCvDocumentCipher({ activeKeyId: keyId, keys });
            encryptors.set(keyId, encryptor);
          }
          return (await encryptor).encrypt(payload, userId, version);
        },
      }
    : undefined;
  try {
    const counts = await prepareStoredCvMigration({
      targets,
      list,
      cipher: migrationCipher,
      stage: async (entry) => {
        await plan.writeFile(`${JSON.stringify(entry)}\n`);
      },
    });
    await plan.close();
    console.log(JSON.stringify({ status: "validated", mode: apply ? "apply" : "dry-run", counts }));
    if (!apply) return;
    const applied = await applyStoredCvMigration(plans(), async (entry) => {
      const query = contractMigrationCompareAndSwapQuery(entry);
      const rows = remoteQuery
        ? await remoteQuery(query.sql, query.params)
        : await execute(contractMigrationCompareAndSwapSql(entry));
      return rows.length === 1;
    });
    const verified = await prepareStoredCvMigration({
      targets,
      list,
      cipher: migrationCipher,
      stage: async () => {
        throw new Error("Stored CV still requires normalization");
      },
    });
    console.log(JSON.stringify({ status: "applied", applied, counts: verified }));
  } finally {
    await plan.close();
    await rm(directory, { recursive: true, force: true });
  }
}

await main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "";
  const reason =
    /^Stored CV validation failed in (cv_document|cv_document_revision|cv_variant|public_cv);/.exec(
      message,
    )?.[1]
      ? "unsupported-stored-contract"
      : message.startsWith("Document migration conflict;")
        ? "concurrent-write-conflict"
        : "migration-unavailable";
  console.error(
    JSON.stringify({
      status: "failed",
      reason,
      action:
        "Resolve validation, target, key, or concurrency errors and rerun dry-run before applying",
    }),
  );
  process.exitCode = 1;
});
