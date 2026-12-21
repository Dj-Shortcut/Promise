'use strict';
const fs=require('node:fs'), {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict'), engine=require('./engine');
const {contract:c,bugs}=require('./candidate.json');
const run=(args,input='')=>{
  const r=spawnSync('lean',args,{input,encoding:'utf8',maxBuffer:16*1024*1024});
  if(r.error) throw r.error;
  assert.equal(r.status,0,r.stdout+r.stderr);
  assert.equal(r.stderr,'');
  return r.stdout.trim();
};
fs.rmSync('proof-report.json',{force:true});
assert.deepEqual(c,engine.standard);
assert.deepEqual(bugs,Array(6).fill(false));

const version=run(['--version']);
console.log(version);
assert.match(version,/version 4\.36\.0,/);
const axioms=run(['Checkout.lean']);
console.log(axioms);
assert.equal(axioms,"'Promise.checkoutRules' depends on axioms: [propext, Quot.sound]\n'Promise.uncappedFails' does not depend on any axioms");
const inputs=[],expected=[];
for(let i=0;i<7776;i++){
  const q=Array.from({length:5},(_,j)=>Math.floor(i/6**j)%6);
  const gross=q.reduce((s,n,j)=>s+n*engine.catalog[j][1],0);
  [0,1,1,2].forEach((coupons,m)=>{
    inputs.push([gross,coupons,c.cap,c.threshold,c.fee].join(' '));
    const a=engine.checkout(q,m,c,bugs);
    expected.push([a.gross,a.discount,a.net,a.shipping,a.total,a.allowed].join(' '));
  });
}
const rows=run(['--run','Checkout.lean'],inputs.join('\n')+'\n');
assert.ok(rows.startsWith(axioms+'\n'));
const outputs=rows.slice(axioms.length+1).split('\n');
assert.equal(outputs.length,expected.length);
outputs.forEach((v,i)=>assert.equal(v,expected[i],'Mismatch at '+i+' input '+inputs[i]));
const hashes=Object.fromEntries(['Checkout.lean','src/lib.rs','src/checkout.rs','src/decision.rs','Cargo.lock','Cargo.toml','web/bridge.ts','target/wasm32-unknown-unknown/release/promise_checkout.wasm','dist/bridge.js','engine.js','candidate.json','lean-check.js'].map(f=>
  [f,require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
fs.writeFileSync('proof-report.json',JSON.stringify({version,axioms,hashes,contract:c,matched:outputs.length},null,2)+'\n');
console.log('PASS   Lean model and repaired Rust/Wasm agree on all '+outputs.length+' cases.');
