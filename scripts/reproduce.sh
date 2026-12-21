#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
expected=$(sed -n 's/^channel = "\(.*\)"/\1/p' rust-toolchain.toml)
test "$(rustc --version | cut -d' ' -f2)" = "$expected"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for build in first second; do
  CARGO_TARGET_DIR="$tmp/$build" cargo build --locked --release --lib --target wasm32-unknown-unknown
  cp "$tmp/$build/wasm32-unknown-unknown/release/promise_checkout.wasm" "$tmp/$build.wasm"
done
cmp "$tmp/first.wasm" "$tmp/second.wasm"
rustc -Vv
shasum -a 256 "$tmp"/*.wasm
