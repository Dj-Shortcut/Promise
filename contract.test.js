'use strict';
const a = require('node:assert/strict');
const {verify,validate} = require('./contract');
const payment = require('./contracts/payment.json');
const good = {unit:'cent',accept:x=>x>=250 && x<=5000};
const pass = verify(payment,good);
a.equal(pass.approved,true);
a.equal(pass.count,10001);
a.equal(pass.method,'finite');
const bad = verify(payment,{unit:'cent',accept:x=>x>250 && x<=5001});
a.deepEqual(bad.results.map(r=>r.example?.input),[undefined,5001,250]);
a.equal(bad.approved,false);
const none = verify(payment,{unit:'cent',accept:()=>false});
a.equal(none.results[0].status,'UNKNOWN');
a.equal(none.approved,false);
a.throws(()=>verify(payment,{...good,unit:'ms'}),/unit/);
a.throws(()=>verify(payment,{...good,accept:()=>1}),/boolean/);
a.throws(()=>validate(require('./contracts/invalid.json')),/version/);
const rule = payment.rules[0];
for (const patch of [{extra:1},{rules:[]},{rules:[rule,rule]}, {version:'1'},
  ...[{unit:'eur'},{min:-1},{max:1.5},{min:20000},{max:1000000},{step:2}]
    .map(x=>({domain:{...payment.domain,...x}})),
  ...[{id:'Bad ID'},{when:'always'},{op:'='},{value:NaN},{value:2**53},{foo:1}]
    .map(x=>({rules:[{...rule,...x}]}))])
  a.throws(()=>validate({...payment,...patch}));
const boundary = Number.MAX_SAFE_INTEGER;
const one = {version:1,domain:{unit:'count',min:boundary,max:boundary},
  rules:[{...rule,op:'==',value:boundary}]};
a.equal(verify(one,{unit:'count',accept:()=>true}).approved,true);
