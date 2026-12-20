const fs = require("node:fs");
const report = require("./proof-report.json");
for (const [f, digest] of Object.entries(report.hashes)) {
  if (
    require("node:crypto")
      .createHash("sha256")
      .update(fs.readFileSync(f))
      .digest("hex") !== digest
  )
    throw Error("Stale report. Run node lean-check.js");
}
const wasm = fs
  .readFileSync("target/wasm32-unknown-unknown/release/promise_checkout.wasm")
  .toString("base64");
const app = [
  'const wasmBase64="' + wasm + '";',
  ...["bridge", "ui"].map((x) => fs.readFileSync("dist/" + x + ".js", "utf8")),
].join("\n");
const page = fs
  .readFileSync("web/template.html", "utf8")
  .replace(
    /<p id="proof">.*?<\/p>/,
    "<p>Lean 4.14.0 checked Promise.checkoutRules for the repaired model. Rust compiled to WebAssembly matched Lean for all 31,104 default cases. Browser edits run finite checks only. The proof excludes Rust, the UI and deployment.</p>",
  )
  .replace("<!--APP-->", () => '<script>\n"use strict";\n' + app + "</script>");
fs.writeFileSync("Promise.html", page);
