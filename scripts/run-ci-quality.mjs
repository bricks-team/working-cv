#!/usr/bin/env node

import { spawn } from "node:child_process";

const phases = [
  [{ args: ["test:repository"], name: "repository" }],
  [
    { args: ["verify:generated"], name: "static" },
    {
      args: ["workspace", "@working-cv/server", "test:integration"],
      name: "d1",
    },
  ],
  [{ args: ["test:workspaces"], name: "unit" }],
  [
    {
      args: ["workspace", "@working-cv/web", "build:cloudflare"],
      env: { VITE_SERVER_URL: "https://api.working.cv" },
      name: "cloudflare-build",
    },
  ],
  [{ args: ["test:e2e:smoke"], name: "browser" }],
];

function run({ args, env, name }) {
  process.stdout.write(`::notice title=${name}::started\n`);
  const child = spawn("yarn", args, {
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  return new Promise((resolve) => {
    child.on("exit", (code, signal) => {
      const succeeded = code === 0 && signal === null;
      process.stdout.write(`::notice title=${name}::${succeeded ? "passed" : "failed"}\n`);
      resolve({ code, name, signal, succeeded });
    });
  });
}

async function runPhases([phase, ...remainingPhases]) {
  if (!phase) return [];
  const results = await Promise.all(phase.map(run));
  const failures = results.filter((result) => !result.succeeded);
  if (failures.length > 0) {
    return failures;
  }
  return runPhases(remainingPhases);
}

const failures = await runPhases(phases);
if (failures.length > 0) {
  process.stderr.write(
    `Quality gate failed: ${failures.map((failure) => failure.name).join(", ")}\n`,
  );
  process.exitCode = 1;
}
