import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildWranglerArgs } from "./d1-test-harness.mjs";

describe("buildWranglerArgs", () => {
  it("always targets an isolated local database", () => {
    const args = buildWranglerArgs("/tmp/working-cv-d1", [
      "d1",
      "migrations",
      "apply",
      "working-cv-db",
    ]);

    assert.equal(args.includes("--local"), true);
    assert.deepEqual(args.slice(-2), ["--persist-to", "/tmp/working-cv-d1"]);
    assert.equal(args.includes("--remote"), false);
  });

  it("rejects remote arguments", () => {
    assert.throws(() =>
      buildWranglerArgs("/tmp/working-cv-d1", ["d1", "execute", "working-cv-db", "--remote"]),
    );
  });
});
