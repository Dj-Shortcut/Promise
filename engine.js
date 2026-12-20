// Node binding for the same binary embedded in the offline demo.
const bytes = require("node:fs").readFileSync(
  require("node:path").join(
    __dirname,
    "target/wasm32-unknown-unknown/release/promise_checkout.wasm",
  ),
);
module.exports = require("./dist/bridge")(bytes);
