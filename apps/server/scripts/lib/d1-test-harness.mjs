import { execFileSync } from "node:child_process";

export function buildWranglerArgs(persistTo, args) {
  if (args.includes("--remote")) {
    throw new Error("Remote D1 access is forbidden in the test harness");
  }

  return [...args, "--local", "--persist-to", persistTo];
}

export function runWrangler(serverRoot, persistTo, args) {
  return execFileSync("yarn", ["wrangler", ...buildWranglerArgs(persistTo, args)], {
    cwd: serverRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

export function executeD1(serverRoot, persistTo, sql) {
  const output = runWrangler(serverRoot, persistTo, [
    "d1",
    "execute",
    "working-cv-db",
    "--command",
    sql,
    "--json",
  ]);
  const results = JSON.parse(output);

  if (!Array.isArray(results) || results.some((result) => !result.success)) {
    throw new Error(`D1 command failed: ${output}`);
  }

  return results.flatMap((result) => result.results ?? []);
}
