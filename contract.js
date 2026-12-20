'use strict';
const checkFinite = require('./finite');

const comparisons = new Map([
  ['>=', (x,y) => x >= y], ['>', (x,y) => x > y],
  ['<=', (x,y) => x <= y], ['<', (x,y) => x < y],
  ['==', (x,y) => x === y], ['!=', (x,y) => x !== y]
]);

function fields(obj, names, path) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
      Object.keys(obj).length !== names.length || !names.every(k => Object.hasOwn(obj,k)))
    throw new TypeError(path + ' must contain exactly ' + names.join(', '));
}
function natural(x, path) {
  if (!Number.isSafeInteger(x) || x < 0)
    throw new TypeError(path + ' must be a nonnegative safe integer');
}

// Accept plain JSON values. Keep a separate immutable copy during evaluation.
function validate(input) {
  fields(input, ['version','domain','rules'], 'contract');
  if (input.version !== 1) throw new TypeError('Unsupported contract version');
  fields(input.domain, ['unit','min','max'], 'domain');
  const {unit,min,max} = input.domain;
  if (!['ms','cent','count'].includes(unit)) throw new TypeError('Unsupported domain.unit');
  natural(min,'domain.min');
  natural(max,'domain.max');
  if (min > max || max-min >= 1000000) throw new RangeError('Expected 1 to 1000000 inputs');
  if (!Array.isArray(input.rules) || !input.rules.length || input.rules.length > 64)
    throw new RangeError('Expected 1 to 64 rules');
  if ((max-min+1)*input.rules.length > 2000000) throw new RangeError('Too many comparisons');
  const ids = new Set();
  const rules = Array.from(input.rules, (rule,i) => {
    const path = 'rules['+i+']';
    fields(rule,['id','when','op','value'],path);
    const {id,when,op,value} = rule;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9._-]{0,63}$/.test(id) || ids.has(id))
      throw new TypeError(path+'.id must be valid and unique');
    ids.add(id);
    if (!['accepted','rejected'].includes(when)) throw new TypeError(path+'.when unsupported');
    if (!comparisons.has(op)) throw new TypeError(path+'.op unsupported');
    natural(value,path+'.value');
    return Object.freeze({id,when,op,value});
  });
  return Object.freeze({version:1,domain:Object.freeze({unit,min,max}),rules:Object.freeze(rules)});
}

function verify(input, adapter) {
  const contract = validate(input);
  const {rules,domain:{unit,min,max}} = contract;
  if (!adapter || adapter.unit !== unit || typeof adapter.accept !== 'function')
    throw new TypeError('Expected an adapter with matching unit and accept function');
  function* cases() {
    for (let x=min; x<=max; x++) yield x;
  }
  const report = checkFinite({
    labels: rules.map(r=>r.id),
    cases: cases(),
    evaluate(x) {
      const accepted = adapter.accept(x);
      if (typeof accepted !== 'boolean') throw new TypeError('Expected a boolean decision');
      const output = accepted ? 'accepted' : 'rejected';
      const checks = rules.map(r => r.when === output ? comparisons.get(r.op)(x,r.value) : null);
      return {checks,output};
    },
    snapshot(x,decision,i) {
      return {input:x,unit,decision,op:rules[i].op,value:rules[i].value};
    }
  });
  return {contract,method:'finite',...report};
}
module.exports = {validate, verify};
