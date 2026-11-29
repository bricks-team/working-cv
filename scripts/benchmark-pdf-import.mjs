import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseWorkingCvPdfPages } from "../apps/web/src/lib/profile-import.ts";

const beforeRef = process.argv[2] ?? "79abeb9";
const sourcePath = "apps/web/src/lib/profile-import.ts";

const item = (str, x, y) => ({ fontName: "Regular", height: 10, str, x, y });

function makePages(count, variation) {
  return Array.from({ length: count }, (_, page) => {
    const items = page === 0 ? [item("Experience", 24, 780)] : [];
    for (let row = 0; row < 8; row += 1) {
      const y = 740 - row * 84;
      items.push(
        item("2020-01 – 2021-02", 24, y),
        item("Seoul", 24, y - 14),
        item(`Company ${page}-${row}`, 160, y),
        item("Engineer", 160, y - 14),
        ...Array.from({ length: 6 }, (_detail, line) =>
          item(`Detail ${line}`, 165, y - 26 - line * 7),
        ),
      );
      if (variation) items.push(item("At boundary", 175, y + 6));
      if (variation === 2) items.push(item("2022-03", 28, y));
    }
    return {
      height: 800,
      items: variation === 3 ? items.slice(0, 1).concat(items.slice(1).toReversed()) : items,
      links: [],
      width: 600,
    };
  });
}

function summary(samples) {
  const ordered = samples.toSorted((left, right) => left - right);
  return {
    median:
      (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.floor(ordered.length / 2)]) / 2,
    min: ordered.at(0),
    max: ordered.at(-1),
  };
}

mkdirSync(".artifacts", { recursive: true });
const directory = mkdtempSync(".artifacts/pdf-import-baseline-");
try {
  const path = resolve(directory, "profile-import.ts");
  writeFileSync(path, execFileSync("git", ["show", `${beforeRef}:${sourcePath}`]));
  const { parseWorkingCvPdfPages: before } = await import(pathToFileURL(path).href);
  for (const count of [2, 10, 25]) {
    const pages = makePages(count, 0);
    const baseline = before(pages);
    assert.equal(baseline.positions.length, count * 8);
    for (const variation of [0, 1, 2, 3]) {
      const input = makePages(count, variation);
      assert.deepEqual(parseWorkingCvPdfPages(input), before(input));
    }
    const samples = { before: [], after: [] };
    const cpuSamples = { before: [], after: [] };
    const parsers = { before, after: parseWorkingCvPdfPages };
    for (let round = 0; round < 9; round += 1) {
      for (const version of round % 2 === 0 ? ["before", "after"] : ["after", "before"]) {
        const start = performance.now();
        const cpuStart = process.cpuUsage();
        const results = Array.from({ length: 8 }, () => parsers[version](pages));
        const cpu = process.cpuUsage(cpuStart);
        const elapsed = performance.now() - start;
        for (const result of results) assert.deepEqual(result, baseline);
        samples[version].push(elapsed / results.length);
        cpuSamples[version].push((cpu.user + cpu.system) / (1000 * results.length));
      }
    }
    process.stdout.write(
      JSON.stringify({
        pages: count,
        positions: baseline.positions.length,
        rounds: 9,
        parsesPerRound: 8,
        beforeMs: summary(samples.before),
        afterMs: summary(samples.after),
        beforeCpuMs: summary(cpuSamples.before),
        afterCpuMs: summary(cpuSamples.after),
      }) + "\n",
    );
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
