#!/usr/bin/env node

import { spawn } from "node:child_process";

const tasks = [
  { args: ["verify:generated"], name: "static" },
  { args: ["test:generated"], name: "unit" },
  {
    args: ["workspace", "@working-cv/server", "test:integration"],
    name: "d1",
  },
  { args: ["test:e2e:smoke"], name: "browser" },
];

function run({ args, name }) {
  process.stdout.write(`::notice title=${name}::started\n`);
  const child = spawn("yarn", args, {
    env: process.env,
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

const results = await Promise.all(tasks.map(run));
const failures = results.filter((result) => !result.succeeded);

if (failures.length > 0) {
  process.stderr.write(
    `Quality gate failed: ${failures.map((failure) => failure.name).join(", ")}\n`,
  );
  process.exitCode = 1;
}
