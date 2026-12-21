#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cargo build --release --locked --bin promise
platform=$(rustc -vV | sed -n 's/^host: //p')
archive="promise-$platform.tar.gz"
mkdir -p dist
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/kit" "$tmp/install"
cp target/release/promise LICENSE CLI.md "$tmp/kit/"
cp -R contracts proofs "$tmp/kit/"
tar -czf "dist/$archive" -C "$tmp/kit" .
(cd dist && shasum -a 256 "$archive" > "$archive.sha256" && shasum -a 256 -c "$archive.sha256")
tar -xzf "dist/$archive" -C "$tmp/install"
cp candidate.json broken.json contracts/invalid.json "$tmp/"
cd "$tmp"
export PATH="$tmp/install:$PATH"
test "$(command -v promise)" = "$tmp/install/promise"
expect() {
  local required=$1 actual=0
  shift
  promise "$@" > output.json 2> error.log || actual=$?
  if [[ "$actual" != "$required" ]]; then cat error.log; exit 1; fi
}
expect 0 candidate.json
expect 0 diff install/contracts/payment.json install/contracts/payment.json
expect 1 diff install/contracts/payment.json install/contracts/payment-revised.json
expect 2 diff install/contracts/payment.json install/contracts/clip.json
expect 1 broken.json
expect 1 demo
expect 1 duration 3000
expect 0 duration 3120
expect 3 duration 15001
expect 2 invalid.json
expect 2 replay duration 3120
expect 1 replay checkout 2 50 5000 499 7
expect 1 replay duration 3000
expect 0 lean install/contracts/clip.json ms 3120 15000
cmp output.json install/proofs/Clip.lean
echo "Archive installed and tested: $archive"
