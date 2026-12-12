import assert from "node:assert/strict";
import { parseWorkingCvPdfPages } from "../apps/web/src/lib/profile-import.ts";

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

for (const count of [2, 10, 25]) {
  const pages = makePages(count, 0);
  const baseline = parseWorkingCvPdfPages(pages);
  assert.equal(baseline.positions.length, count * 8);
  const boundary = parseWorkingCvPdfPages(makePages(count, 1));
  assert.deepEqual(parseWorkingCvPdfPages(makePages(count, 3)), boundary);
  const repeated = parseWorkingCvPdfPages(makePages(count, 2));
  for (const result of [boundary, repeated]) {
    assert.deepEqual(
      result.positions.map(({ role }) => role),
      baseline.positions.map(({ company }) => company),
    );
    assert.ok(result.positions.every(({ company }) => company === "At boundary"));
  }
  assert.ok(repeated.positions.every(({ startDate }) => startDate === "2022-03"));
  const samples = [];
  const cpuSamples = [];
  for (let round = 0; round < 9; round += 1) {
    const start = performance.now();
    const cpuStart = process.cpuUsage();
    const results = Array.from({ length: 8 }, () => parseWorkingCvPdfPages(pages));
    const cpu = process.cpuUsage(cpuStart);
    const elapsed = performance.now() - start;
    for (const result of results) assert.deepEqual(result, baseline);
    samples.push(elapsed / results.length);
    cpuSamples.push((cpu.user + cpu.system) / (1000 * results.length));
  }
  process.stdout.write(
    JSON.stringify({
      pages: count,
      positions: baseline.positions.length,
      rounds: samples.length,
      parsesPerRound: 8,
      elapsedMs: summary(samples),
      cpuMs: summary(cpuSamples),
    }) + "\n",
  );
}
