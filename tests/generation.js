const assert = require("node:assert/strict");
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const binary =
  process.platform === "win32"
    ? "target/release/promise.exe"
    : "target/release/promise";
function invoke(command, args, status = 0) {
  const r = spawnSync(command, args, { encoding: "utf8" });
  assert.equal(
    r.status,
    status,
    [command, ...args, r.error, r.stdout, r.stderr].join(" "),
  );
  return r.stdout;
}
function generate(name, unit, min, max, status = 0) {
  return invoke(
    binary,
    ["lean", "contracts/" + name + ".json", unit, String(min), String(max)],
    status,
  );
}
for (const [file, source] of [
  ["proofs/Clip.lean", generate("clip", "ms", 3120, 15000)],
  ["proofs/Payment.lean", generate("payment", "cent", 250, 5000)],
]) {
  assert.equal(source, fs.readFileSync(file, "utf8"));
  const log = invoke("lean", [file]);
  assert.doesNotMatch(log, /sorry|admit/i);
  assert.equal(
    log.match(/depends on axioms/g)?.length,
    source.match(/theorem rule/g).length,
  );
}
fs.mkdirSync("dist", { recursive: true });
for (const bad of [
  generate("clip", "ms", 3000, 15000),
  generate("clip", "ms", 15001, 15002),
  generate("payment", "cent", 251, 5000),
]) {
  fs.writeFileSync("dist/Negative.lean", bad);
  assert.match(invoke("lean", ["dist/Negative.lean"], 1), /error:/);
}
generate("clip", "cent", 0, 100, 2);
generate("invalid", "ms", 0, 100, 2);
generate("clip", "ms", 5, 4, 2);
const clip = JSON.parse(fs.readFileSync("contracts/clip.json"));
clip.rules[0].op = "eval";
fs.writeFileSync("dist/Invalid.json", JSON.stringify(clip));
invoke(binary, ["lean", "dist/Invalid.json", "ms", "0", "100"], 2);
for (const args of [["demo"], ["duration", "3000"]]) {
  const failures = JSON.parse(invoke(binary, args, 1)).results.filter(
    (r) => r.status === "FAIL",
  );
  assert.equal(failures.length, args[0] === "demo" ? 3 : 1);
  for (const rule of failures) {
    const [cmd, ...args] = rule.evidence.replay.split(" ");
    assert.equal(cmd, "promise");
    const replay = JSON.parse(invoke(binary, args, 1));
    assert.deepEqual(replay.results, [rule]);
  }
}
console.log("Lean fixtures, rejection checks and four CLI replays passed");

// A singleton accepted interval makes every supported comparison easy to audit.
const expressions = [
  [">", 4],
  [">=", 5],
  ["==", 5],
  ["!=", 4],
  ["<=", 5],
  ["<", 6],
];
const comparisons = {
  version: 1,
  domain: { unit: "count", min: 0, max: 10 },
  rules: expressions.map(([op, value], i) => ({
    id: "operator." + i,
    when: "accepted",
    op,
    value,
  })),
};
fs.writeFileSync("dist/Ops.json", JSON.stringify(comparisons));
const ops = invoke(binary, ["lean", "dist/Ops.json", "count", "5", "5"]);
fs.writeFileSync("dist/Ops.lean", ops);
assert.doesNotMatch(invoke("lean", ["dist/Ops.lean"]), /sorry|admit/i);
