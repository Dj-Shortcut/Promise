#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dist/proof
lean -o dist/proof/Checkout.olean Checkout.lean
exportFile=dist/proof/c.ndjson
LEAN_PATH=dist/proof leanexport Checkout -- Promise.checkoutRules Promise.uncappedFails > "$exportFile"
node - "$exportFile" <<'JS'
const rows=require('fs').readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
for (const name of ['checkoutRules','uncappedFails']) {
  const id=rows.find(row=>row.str?.str===name)?.in;
  if (!id || !rows.some(row=>row.thm?.name===id)) throw Error('Missing theorem '+name);
}
JS
lake check --paranoid --from-export "$exportFile"
