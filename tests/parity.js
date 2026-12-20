const { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const engine = require("../engine");
const fs = require("node:fs");
const path = require("node:path");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "promise-"));
const file = path.join(dir, "case.json");
const binary =
  process.platform === "win32"
    ? "target/release/promise.exe"
    : "target/release/promise";
try {
  for (let i = 0; i < 64; i++) {
    const bugs = engine.original.map((_, j) => Boolean(i & (1 << j)));
    const expected = engine.verify(engine.standard, bugs);
    fs.writeFileSync(file, JSON.stringify(expected));
    const native = spawnSync(binary, [file], { encoding: "utf8" });
    assert.equal(native.status, expected.approved ? 0 : 1, native.stderr);
    const actual = JSON.parse(native.stdout);
    for (const rule of actual.results) {
      if (rule.status === "FAIL") assert.ok(rule.evidence.replay);
      delete rule.evidence; // CLI-only explanation
    }
    assert.deepEqual(actual, expected);
  }
  fs.writeFileSync(file, "{}");
  assert.equal(spawnSync(binary, [file]).status, 2);
  console.log("All 64 native and Wasm checkout reports agree");
} finally {
  fs.rmSync(dir, { recursive: true });
}
