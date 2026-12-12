import assert from "node:assert/strict";
import { test } from "node:test";
import { observeOperation } from "../apps/server/src/operation-logging.ts";

await test("operation-privacy", async () => {
  const { info, error } = console;
  const records = [];
  const failure = new Error("private message");
  try {
    console.info = console.error = (...args) => records.push(args);
    assert.equal(await observeOperation("cv.save", async () => "private data"), "private data");
    await assert.rejects(
      observeOperation("cv.save", () => Promise.reject(failure)),
      (reason) => reason === failure,
    );
  } finally {
    console.info = info;
    console.error = error;
  }
  assert.equal(records.length, 2);
  for (const [index, outcome] of ["success", "failure"].entries()) {
    const [{ durationMs }] = records[index];
    assert.ok(Number.isFinite(durationMs));
    assert.deepEqual(records[index], [
      { event: "operation", operation: "cv.save", outcome, durationMs },
    ]);
  }
});
