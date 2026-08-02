import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

test("compiles the global stylesheet with the public design tokens", async () => {
  const compilerPath = fileURLToPath(
    new URL("../../../scripts/compile-global-css.mjs", import.meta.url),
  );

  const { stdout } = await promisify(execFile)(process.execPath, [compilerPath], {
    maxBuffer: 4 * 1024 * 1024,
  });

  expect(stdout).toContain(".bg-background-brand");
  expect(stdout).toContain("background-color: var(--background-brand)");
  expect(stdout).toContain(".text-foreground-neutral");
  expect(stdout).toContain("color: var(--foreground-neutral)");
  expect(stdout).toContain(".border-stroke-neutral");
  expect(stdout).toContain("border-color: var(--stroke-neutral)");
  expect(stdout).toContain(".text-caption");
  expect(stdout).toContain("font-size: var(--font-size-caption)");
  expect(stdout).toContain("line-height: var(--tw-leading, var(--line-height-normal))");
});
