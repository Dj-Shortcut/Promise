const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const payment = require("../contracts/payment.json");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "promise-diff-"));
const binary = process.platform === "win32" ? "target/release/promise.exe" : "target/release/promise";

function diff(a, b, status) {
  const files = [a, b].map((c, i) => {
    const file = path.join(dir, i + ".json");
    fs.writeFileSync(file, JSON.stringify(c));
    return file;
  });
  const result = spawnSync(binary, ["diff", ...files], { encoding: "utf8" });
  assert.equal(result.status, status, result.stderr + result.stdout);
  if (status === 2) return result.stderr;
  const report = JSON.parse(result.stdout);
  assert.equal(report.reviewRequired, status === 1);
  return report;
}

try {
  const revised = structuredClone(payment);
  revised.rules[1].op = "<";
  revised.rules[1].value = 5001;
  revised.rules.reverse();
  diff(payment, revised, 0);

  const loose = structuredClone(payment);
  loose.rules.pop();
  assert.deepEqual(diff(payment, loose, 1).ranges, [
    { first: 250, last: 250, before: "must_accept", after: "either" },
  ]);
  assert.equal(diff(loose, payment, 1).ranges[0].after, "must_accept");

  const wider = structuredClone(payment);
  wider.rules[1].value = 10000;
  wider.rules[0].value = 0;
  const result = diff(payment, wider, 1);
  assert.equal(result.changedInputs, 5250);
  assert.deepEqual(result.ranges.map(r => [r.first, r.last]), [[0,249],[5001,10000]]);

  const coverage = structuredClone(loose);
  coverage.rules.push({ id: "extra", when: "rejected", op: ">=", value: 0 });
  assert.equal(diff(loose, coverage, 1).changedInputs, 0);
  coverage.domain.max = 9999;
  assert.match(diff(payment, coverage, 2), /Domain/);
  coverage.domain = { ...payment.domain, unit: "count" };
  assert.match(diff(payment, coverage, 2), /unit/);
  const conflict = structuredClone(payment);
  conflict.rules[0].value++;
  assert.match(diff(payment, conflict, 2), /candidate at 250/);
  const dead = structuredClone(loose);
  dead.rules[0].value = 5001;
  assert.match(diff(dead, payment, 2), /coverage/);
  diff(payment, {}, 2);

  const safe = Number.MAX_SAFE_INTEGER;
  const edge = structuredClone(loose);
  edge.domain = { unit: "count", min: safe-1, max: safe };
  edge.rules = [{ id:"edge", when:"accepted", op:"==", value:safe }];
  const flipped = structuredClone(edge);
  flipped.rules[0].op = "!=";
  assert.equal(diff(edge, flipped, 1).ranges[1].last, safe);
  console.log("Contract revision checks passed");
} finally {
  fs.rmSync(dir, {recursive:true, force:true});
}
