import assert from 'node:assert/strict';
import {parse,contrasts,compare} from '../dist/review.js';
const unclear='Accept payments between €2.50 and €50.00.';
assert.equal(parse(unclear),null);
const rows=contrasts(unclear);
assert.deepEqual(rows.map(row=>row.cent),[249,250,251,4999,5000,5001]);
assert.deepEqual(rows[1],{cent:250,closed:true,open:false,lowerOnly:true,upperOnly:false});
assert.deepEqual(rows[4],{cent:5000,closed:true,open:false,lowerOnly:false,upperOnly:true});
assert.deepEqual(contrasts('Accept payments between €0.00 and €100.00').map(r=>r.cent),[0,1,9999,10000]);
for(const text of [
  'Accept payments from €0.001 through €50.00 inclusive',
  'Accept payments from €0.00 through €100.01 inclusive',
  'Accept payments from €1.00 to €1.01, excluding both limits',
  'Accept deposits from €7.00 through €6.00 inclusive',
  'Accept refunds from €1.00 through €7.00 inclusive unless flagged',
  'Accept payments from $2.50 through $50.00 inclusive'
])assert.equal(parse(text),null);
const band=parse('Accept payments from €2.50 through €50.00 inclusive');
assert.deepEqual(compare(band,x=>x===250).example,{cent:251,expected:true,observed:false});
assert.deepEqual(compare(band,x=>x>=250&&x<=5001).example,{cent:5001,expected:false,observed:true});
assert.throws(()=>compare(band,()=>1));
assert.throws(()=>compare({low:0,high:10001},()=>true));
assert.ok(compare({low:0,high:10000},()=>true).approved);
