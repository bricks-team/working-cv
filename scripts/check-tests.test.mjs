import assert from "node:assert/strict";
import test from "node:test";
import { checkTestPath, checkTestSource } from "./check-tests.mjs";

test("detects imported runner aliases, namespaces, chains, and computed focus", () => {
  for (const source of [
    'import { fit as check } from "vitest"; check("case", () => {});',
    'import { it as check } from "vitest"; check.only("case", () => {});',
    'import * as runner from "vitest"; runner.describe.only("suite", () => {});',
    'import { test } from "@playwright/test"; test.describe.serial.only("suite", () => {});',
    'import { isolatedTest as test } from "./fixtures"; test["only"]("case", () => {});',
    'import { test as base } from "./fixtures"; const test = base.extend({}); test.only("case", () => {});',
    'import { it } from "vitest"; it.each([1]).only("case", () => {});',
    'import test from "node:test"; test("case", { only: true }, () => {});',
  ])
    assert.notDeepEqual(checkTestSource(source, "fixture.test.ts"), []);
});

test("ignores text, unrelated ports, and shadowed runner names", () => {
  const source = `import { test } from "vitest";
    const text = 'test.only("case")';
    const port = { only() {} }; port.only();
    test("case", () => {});
    test.each([{ only: true }])("parameter data", () => {});
    function invoke(test) { test.only(); }
    { const test = port; test.only(); }
  `;
  assert.deepEqual(checkTestSource(source, "fixture.test.ts"), []);
  assert.deepEqual(
    checkTestSource(
      'import test from "node:test"; test("case", { only: false }, () => {});',
      "fixture.test.mjs",
    ),
    [],
  );
});

test("preserves JSX, Node suites, and browser entry conventions", () => {
  for (const file of [
    "apps/web/src/form.test.tsx",
    "packages/icon/src/icon.test.tsx",
    "scripts/check-tests.test.mjs",
    "apps/server/src/api.test.ts",
    "apps/web/e2e/navigation.spec.ts",
  ]) {
    assert.deepEqual(checkTestPath(file), []);
  }
  assert.notDeepEqual(checkTestPath("apps/web/src/form.spec.ts"), []);
  assert.notDeepEqual(checkTestPath("apps/web/unused/form.test.ts"), []);
  assert.notDeepEqual(checkTestPath("scripts/unused/guard.test.mjs"), []);
  assert.notDeepEqual(checkTestPath("apps/web/e2e/navigation.test.ts"), []);
});
