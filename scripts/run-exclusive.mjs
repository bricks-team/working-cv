#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { userInfo } from "node:os";

const command = ["bun", "run", ...process.argv.slice(2)];
const lock = `/tmp/working-cv-verification-${userInfo().uid}.lock`;
const BUSY = 75;
const lockers = {
  darwin: {
    wait: ["lockf", "-k", lock],
    probe: ["lockf", "-k", "-s", "-t", "0", lock, "true"],
  },
  linux: {
    wait: ["flock", lock],
    probe: ["flock", "--nonblock", "--conflict-exit-code", String(BUSY), lock, "true"],
  },
};

function run([file, ...args], stdio = "inherit") {
  return spawnSync(file, args, { stdio });
}

const locker = process.env.CI ? undefined : lockers[process.platform];
const probe = locker && run(locker.probe, "ignore").status;
if (probe === BUSY)
  console.error("Waiting for another working-cv verification or build to finish.");
const lockable = probe === 0 || probe === BUSY;
process.exitCode = run(lockable ? [...locker.wait, ...command] : command).status ?? 1;
