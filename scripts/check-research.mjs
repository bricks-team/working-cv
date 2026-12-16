#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { repositoryFiles } from "./check-writing.mjs";

const ledger = JSON.parse(readFileSync("research/sources.json", "utf8"));
const files = new Set(repositoryFiles());
const lockedVersions = new Map();
for (const match of readFileSync("bun.lock", "utf8").matchAll(
  /"((?:@[^"/]+\/)?[^"]+)": \["\1@([^"]+)"/g,
)) {
  lockedVersions.set(match[1], match[2]);
}
const topics = Object.keys(ledger);
assert(
  topics.some((key) => key.startsWith("external/")),
  "Missing external research sources",
);
assert(
  topics.some((key) => key.startsWith("internal/")),
  "Missing internal research evidence",
);

for (const [topic, record] of Object.entries(ledger)) {
  assert(/^(?:external|internal)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+$/.test(topic), topic);
  const external = topic.startsWith("external/");
  const keys = external ? ["reviewed", "sources", "licenses", "evidence"] : ["evidence"];
  assert(
    Object.keys(record).every((key) => keys.includes(key)),
    topic,
  );
  for (const field of external ? ["sources", "evidence"] : ["evidence"]) {
    const values = record[field];
    assert(
      Array.isArray(values) && values.length > 0 && values.length === new Set(values).size,
      `${topic}: expected unique, nonempty ${field}`,
    );
  }
  for (const path of record.evidence) {
    assert(files.has(path) && !path.startsWith("research/"), `${topic}: invalid evidence ${path}`);
  }
  if (!external) continue;

  assert(
    /^\d{4}-\d{2}-\d{2}$/.test(record.reviewed) &&
      new Date(record.reviewed).toISOString().slice(0, 10) === record.reviewed,
    `${topic}: invalid review date`,
  );
  for (const source of record.sources) {
    assert(
      URL.canParse(source) && new URL(source).protocol === "https:",
      `${topic}: expected HTTPS source`,
    );
  }
  if (Object.hasOwn(record, "licenses")) {
    assert(Object.keys(record.licenses).length > 0, topic);
    for (const [dependency, license] of Object.entries(record.licenses)) {
      assert(
        /^[a-z][a-z0-9.-]*(?:@[a-z0-9.-]+)?$/.test(dependency) &&
          /^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(license),
        `${topic}: invalid license record`,
      );
      const versioned = /^(?<name>[a-z][a-z0-9.-]*)@(?<version>\d+\.\d+\.\d+)$/.exec(dependency);
      const locked = versioned && lockedVersions.get(versioned.groups.name);
      assert(
        !versioned || !locked || versioned.groups.version === locked,
        `${topic}: ${dependency} is not the locked ${versioned?.groups.name}@${locked}. Update the license record in research/sources.json.`,
      );
    }
  }
}

console.log("Validated research provenance for " + topics.length + " topics.");
