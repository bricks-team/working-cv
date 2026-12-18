import assert from "node:assert/strict";
import { test } from "node:test";
import { licenseMatchesLock, lockedPackageVersions } from "./check-research.mjs";

const lock = `{
  "packages": {
    "@react-pdf/renderer": ["@react-pdf/renderer@4.9.2", ""],
    "semver": ["semver@7.8.6", ""],
    "@babel/core/semver": ["semver@6.3.2", ""],
    "unenv": ["unenv@2.0.0-rc.24", ""],
    "@cloudflare/workers-types": ["@cloudflare/workers-types@5.20261210.1", ""],
    "plain-package": ["plain-package", ""],
  },
}`;
const versions = lockedPackageVersions(lock);

await Promise.all(
  [
    ["@react-pdf/renderer@4.9.2", true],
    ["semver@6.3.2", true],
    ["semver@7.8.6", true],
    ["simple-icons", true],
    ["unenv@2.0.0-rc.24", true],
    ["@cloudflare/workers-types@5.20261210.1", true],
    ["tabler-icons@3.46.0", true],
    ["semver@1.2.3", false],
  ].map(([dependency, matches]) =>
    test(dependency, () => {
      assert.equal(licenseMatchesLock(dependency, versions), matches);
    }),
  ),
);

await test("empty or unreadable lockfile packages fail", () => {
  assert.throws(() => lockedPackageVersions("{"), /not readable JSON/);
  assert.throws(
    () => lockedPackageVersions(JSON.stringify({ packages: {} })),
    /empty or unreadable/,
  );
  assert.throws(() => lockedPackageVersions(JSON.stringify({})), /empty or unreadable/);
});
