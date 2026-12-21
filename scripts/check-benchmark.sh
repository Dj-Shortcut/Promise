#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
shasum -a 256 -c benchmark/SHA256SUMS
for split in dev validation; do
  baseline=benchmark/baseline.json
  if [[ $split == validation ]]; then baseline=benchmark/baseline-validation.json; fi
  node benchmark/score.mjs "$split" baseline | diff -u "$baseline" -
  for mode in seed expanded; do
    node benchmark/score.mjs "$split" "$mode" | diff -u "benchmark/$split-$mode.json" -
  done
done
node tests/interval.mjs
