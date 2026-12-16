#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { repositoryFiles } from "./check-writing.mjs";

const packageName = /^(?:@[a-z0-9-]+\/)?[a-z][a-z0-9.-]*$/;
const licenseId = /^[a-zA-Z0-9][a-zA-Z0-9.-]*$/;
const versionText = /^[A-Za-z0-9][A-Za-z0-9.+_-]*$/;

export function splitLicenseName(dependency) {
  const at = dependency.lastIndexOf("@");
  if (at <= 0) return { name: dependency, version: null };
  return { name: dependency.slice(0, at), version: dependency.slice(at + 1) };
}

export function lockedPackageVersions(lockText) {
  let lock;
  try {
    lock = JSON.parse(lockText);
  } catch {
    try {
      lock = JSON.parse(lockText.replace(/,(\s*[}\]])/g, "$1"));
    } catch (error) {
      throw new Error(`bun.lock is not readable JSON (${error.message})`, { cause: error });
    }
  }
  const packages = lock?.packages;
  if (!packages || typeof packages !== "object" || Array.isArray(packages)) {
    throw new Error("bun.lock packages is empty or unreadable");
  }
  const versions = new Map();
  for (const entry of Object.values(packages)) {
    const spec = Array.isArray(entry) ? entry[0] : "";
    if (typeof spec !== "string") continue;
    const { name, version } = splitLicenseName(spec);
    if (!version) continue;
    const installed = versions.get(name) ?? new Set();
    installed.add(version);
    versions.set(name, installed);
  }
  if (versions.size === 0) throw new Error("bun.lock packages is empty or unreadable");
  return versions;
}

export function licenseMatchesLock(dependency, versions) {
  const { name, version } = splitLicenseName(dependency);
  if (!version) return true;
  const locked = versions.get(name);
  if (!locked) return true;
  return locked.has(version);
}

function lockedVersionMessage(dependency, versions) {
  const { name } = splitLicenseName(dependency);
  const locked = [...(versions.get(name) ?? [])].join(", ");
  return `${dependency} is not a locked ${name} version (${locked}). Update the license record in research/sources.json.`;
}
export function checkResearch(ledger, files, lockedVersions) {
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
      assert(
        files.has(path) && !path.startsWith("research/"),
        `${topic}: invalid evidence ${path}`,
      );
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
        const { name, version } = splitLicenseName(dependency);
        assert(
          packageName.test(name) &&
            (version === null || versionText.test(version)) &&
            licenseId.test(license),
          `${topic}: invalid license record`,
        );
        assert(
          licenseMatchesLock(dependency, lockedVersions),
          `${topic}: ${lockedVersionMessage(dependency, lockedVersions)}`,
        );
      }
    }
  }

  console.log("Validated research provenance for " + topics.length + " topics.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ledger = JSON.parse(readFileSync("research/sources.json", "utf8"));
  const files = new Set(repositoryFiles());
  const lockedVersions = lockedPackageVersions(readFileSync("bun.lock", "utf8"));
  checkResearch(ledger, files, lockedVersions);
}
