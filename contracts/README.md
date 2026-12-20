# Decision contracts v1

A contract describes constraints on inputs accepted or rejected by a separate synchronous function. [clip.json](clip.json) and [payment.json](payment.json) are valid examples. [invalid.json](invalid.json) demonstrates an unsupported version.

After `npm ci && npm run build`, run this example from the repository root with Node.js.

```js
const {verify} = require('./contract');
const contract = require('./contracts/payment.json');
const result = verify(contract, {
  unit: 'cent',
  accept: amount => amount > 250 && amount <= 5001
});
console.log(result.results);
```

The example wrongly rejects 250 cents and accepts 5,001 cents. Change the comparisons to >= 250 and <= 5000 to pass. The contract only requires acceptance at the lower endpoint. It does not require every amount in between to be accepted.

## Schema

- The root contains exactly version (integer 1), domain and rules.
- The domain contains unit (ms, cent or count), min and max. Both bounds are included. Step is one. Use one unit throughout, including the adapter. Currency conversion is outside the checker.
- Supply 1–64 rules with exactly id, when, op and value. IDs match `^[a-z][a-z0-9._-]{0,63}$` and must be unique.
- When the decision matches **when** (accepted or rejected), compare the input on the left with **value** on the right using one of `>=`, `>`, `<=`, `<`, `==`, `!=`.
- Bounds and values are nonnegative safe integers. At most one million inputs and two million input-rule pairs are allowed. Unknown versions, extra fields and invalid data throw before enumeration.

The [validator and runner](../src/decision.rs) consume parsed JSON and a trusted deterministic adapter. Each decision must be a boolean. Errors stop evaluation. Each rule reports its ID as label, counts and the first failing input if any. Zero applicable cases yield UNKNOWN and block approval. A pass covers the declared finite range only. Callback checks are finite. The [Lean generator](../CLI.md) supports a separate inclusive interval model. The multi-input checkout keeps its original contract and proof.
