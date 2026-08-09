import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createCheckCommands, parseNullSeparatedPaths } from "./check-staged-files.mjs";

describe("parseNullSeparatedPaths", () => {
  it("preserves spaces in staged file paths", () => {
    assert.deepEqual(parseNullSeparatedPaths("src/with space.ts\0README.md\0"), [
      "src/with space.ts",
      "README.md",
    ]);
  });

  it("drops empty records produced by a trailing separator", () => {
    assert.deepEqual(parseNullSeparatedPaths("README.md\0\0"), ["README.md"]);
  });
});

describe("createCheckCommands", () => {
  it("runs Oxlint on staged JavaScript files and Oxfmt on every staged file", () => {
    assert.deepEqual(createCheckCommands(["src/app.tsx", "README.md"]), [
      {
        args: [
          "oxlint",
          "--report-unused-disable-directives",
          "--deny-warnings",
          "--",
          "src/app.tsx",
        ],
        command: "yarn",
      },
      {
        args: [
          "oxfmt",
          "--check",
          "--no-error-on-unmatched-pattern",
          "--",
          "src/app.tsx",
          "README.md",
        ],
        command: "yarn",
      },
    ]);
  });

  it("skips Oxlint when no staged JavaScript file exists", () => {
    assert.deepEqual(createCheckCommands(["README.md"]), [
      {
        args: ["oxfmt", "--check", "--no-error-on-unmatched-pattern", "--", "README.md"],
        command: "yarn",
      },
    ]);
  });

  it("does not run a whole-repository check when no file is staged", () => {
    assert.deepEqual(createCheckCommands([]), []);
  });
});
