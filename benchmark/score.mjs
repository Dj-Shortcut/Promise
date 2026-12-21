import {scenarios,variants} from './suite.mjs';
import {verify} from '../contract.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fixture=JSON.parse(readFileSync(new URL('../contracts/payment.json',import.meta.url)));
const split=process.argv[2]??'dev';
assert(['dev','validation'].includes(split),'Reserved scenarios are excluded');
const mode=process.argv[3]??'baseline';
const candidate=mode==='baseline'?null:await import('../dist/review.js');
const rows=scenarios().filter(s=>s.split===split);
assert.equal(rows.length,split==='dev'?60:20);
const stats={split,mode,scenarios:rows.length,correctApproved:0,falseApprovals:0,caught:0,abstained:0,ambiguousDeferred:0,wrongTemplates:0,misses:{}};
for(const row of rows){
  const {lo,hi}=row;
  const spec=structuredClone(fixture);
  spec.rules.forEach((r,i)=>r.value=i===1?hi:lo);
  const proposed=candidate?.parse(row.sentence,mode);
  if(candidate){
    if(candidate.parse(row.ambiguous,mode)===null)stats.ambiguousDeferred++;
    if(proposed&&(proposed.low!==lo||proposed.high!==hi))stats.wrongTemplates++;
  }
  const tests=Object.entries(variants(row));
  assert.equal(tests.length,11);
  for(const [name,accept] of tests){
    if(candidate&&!proposed){ stats.abstained++; continue; }
    const ok=candidate?candidate.compare(proposed,accept).approved:
      verify(spec,{unit:'cent',accept}).approved;
    if(name==='correct')stats.correctApproved+=Number(ok);
    else if(ok){
      stats.falseApprovals++;
      stats.misses[name]=(stats.misses[name]??0)+1;
    }else stats.caught++;
  }
}
console.log(JSON.stringify(stats,null,2));
