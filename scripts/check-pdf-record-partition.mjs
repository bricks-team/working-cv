import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

function query(size, comparison) {
  const thresholds = Array.from({ length: size }, (_, index) => `cut${index}`);
  const sorted = thresholds
    .slice(1)
    .map((cut, index) => `(assert (>= ${thresholds[index]} ${cut}))`);
  const guards = thresholds.map((cut) => `(>= ${cut} y)`);
  const rank = guards.map((guard) => `(ite ${guard} 1 0)`).join(" ");
  const steps = [];
  for (let index = 0; index < Math.ceil(Math.log2(size + 1)); index += 1) {
    steps.push(
      `(define-fun mid${index} () Int (div (+ lo${index} hi${index}) 2))`,
      `(define-fun right${index} () Bool (${comparison} y (cut mid${index})))`,
      `(define-fun lo${index + 1} () Int (ite (and (< lo${index} hi${index}) right${index}) (+ mid${index} 1) lo${index}))`,
      `(define-fun hi${index + 1} () Int (ite (and (< lo${index} hi${index}) (not right${index})) mid${index} hi${index}))`,
    );
  }
  const selected = `(ite (<= y bottom) -1 (- lo${Math.ceil(Math.log2(size + 1))} 1))`;
  const expected = `(ite (<= y bottom) -1 (- (+ 0 ${rank}) 1))`;
  const intervals = guards.map(
    (guard, index) =>
      `(ite (and ${guard} (> y ${thresholds[index + 1] ?? "bottom"}) (> y bottom)) 1 0)`,
  );
  const lookup = thresholds.reduceRight(
    (rest, cut, index) => `(ite (= i ${index}) ${cut} ${rest})`,
    "0",
  );
  return [
    "(push)",
    "(declare-const y Real)",
    "(declare-const bottom Real)",
    ...thresholds.map((cut) => `(declare-const ${cut} Real)`),
    ...sorted,
    `(define-fun cut ((i Int)) Real ${lookup})`,
    "(define-fun lo0 () Int 0)",
    `(define-fun hi0 () Int ${size})`,
    ...steps,
    `(assert (or (not (= ${selected} ${expected})) (not (= (+ 0 ${intervals.join(" ")}) (ite (= ${expected} -1) 0 1)))))`,
    "(check-sat)",
    ...(comparison === "<" ? ["(get-value (y cut0 bottom))"] : []),
    "(pop)",
  ].join("\n");
}

const progressLemma = `
(push)
(declare-const size Int)
(declare-const rank Int)
(declare-const lo Int)
(declare-const hi Int)
(assert (and (<= 0 lo) (<= lo rank) (<= rank hi) (<= hi size) (< lo hi)))
(define-fun mid () Int (div (+ lo hi) 2))
(define-fun nextLo () Int (ite (< mid rank) (+ mid 1) lo))
(define-fun nextHi () Int (ite (< mid rank) hi mid))
(assert (not (and
  (<= 0 nextLo) (<= nextLo rank) (<= rank nextHi) (<= nextHi size)
  (< (- nextHi nextLo) (- hi lo)))))
(check-sat)
(pop)
`;

const sizes = Array.from({ length: 16 }, (_, index) => index + 1);
const result = execFileSync("z3", ["-in"], {
  encoding: "utf8",
  input: [
    "(set-option :timeout 10000)",
    progressLemma,
    ...sizes.map((size) => query(size, "<=")),
    query(1, "<"),
  ].join("\n"),
});
const lines = result.trim().split("\n");
assert.equal(lines[0], "unsat");
assert.deepEqual(
  lines.slice(1, sizes.length + 1),
  sizes.map(() => "unsat"),
);
assert.equal(lines[sizes.length + 1], "sat");
process.stdout.write(
  "Search preserves the rank and shrinks for any size. No partition counterexamples for 1–16 sorted cuts.\n",
);
process.stdout.write(
  `Replacing the inclusive upper edge with a strict edge has a counterexample:\n${lines.slice(sizes.length + 2).join("\n")}\n`,
);
