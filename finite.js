'use strict';

// Each case returns one boolean per rule. null means the rule does not apply.
// Domain adapters supply the complete input stream and stable evidence snapshots.
function checkFinite({labels, cases, evaluate, snapshot, rank = () => 0}) {
  if (!Array.isArray(labels) || !labels.length ||
      new Set(labels).size !== labels.length ||
      !Array.from(labels).every(x => typeof x === 'string' && x.trim())) {
    throw new TypeError('Expected unique nonempty rule labels');
  }
  const results = labels.map(label => ({label, failures:0, applicable:0, example:null}));
  const scores = labels.map(() => Infinity);
  let count = 0;
  for (const input of cases) {
    const {checks, output} = evaluate(input);
    if (!Array.isArray(checks) || checks.length !== results.length)
      throw new TypeError('Expected one result per rule');
    count++;
    for (let i=0; i<checks.length; i++) {
      const ok = checks[i];
      if (ok === null) continue;
      if (typeof ok !== 'boolean') throw new TypeError('Invalid verdict');
      const rule = results[i];
      rule.applicable++;
      if (ok) continue;
      rule.failures++;
      const score = rank(input, output, i);
      if (!Number.isFinite(score)) throw new TypeError('Invalid example rank');
      if (score < scores[i]) {
        scores[i] = score;
        rule.example = snapshot(input, output, i);
        if (rule.example == null) throw new TypeError('Missing failure evidence');
      }
    }
  }
  for (const r of results) r.status = r.failures ? 'FAIL' : r.applicable ? 'PASS' : 'UNKNOWN';
  return {count, results, approved:results.every(r => r.status === 'PASS')};
}
if (typeof module !== 'undefined') module.exports = checkFinite;
