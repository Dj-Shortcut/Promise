# Exact interval experiment

A shop wants to allow **every** amount from €2.50 through €50.00 inclusive, and reject everything else. A system that accepts only €2.50 satisfies the weaker v0.3 payment fixture. The experimental checker returns €2.51 as the first disagreement. Both outcomes follow from the respective requirements.

## Reproduce

Run `npm ci` and `npm run benchmark` with Node 22. This checks fixture and scorer hashes, replays all six runs against committed JSON and tests edge cases. Run `bash scripts/reproduce.sh` separately to compare two clean Wasm builds on the same host. Run `bash scripts/check-kernels.sh` on Linux with bubblewrap and the pinned Lean distribution to replay the two checkout theorems. Those proofs do not cover the parser or this experiment.

## Outcomes

Each scenario has ten incorrect functions and one correct control. The target accepts exactly one inclusive interval of integer EUR cents in 0 through 10,000. The experimental comparator checks all 10,001 inputs for deterministic functions. A skipped case counts as neither caught nor passed.

| Split and method | Incorrect passed | Incorrect caught | Correct passed | Skipped functions |
|---|---:|---:|---:|---:|
| Development, payment fixture | 240 | 360 | 60 | 0 |
| Development, one phrase | 0 | 120 | 12 | 528 |
| Development, five phrases | 0 | 600 | 60 | 0 |
| Validation, payment fixture | 80 | 120 | 20 | 0 |
| Validation, one phrase | 0 | 40 | 4 | 176 |
| Validation, five phrases | 0 | 200 | 20 | 0 |

The fixture gets the bounds directly. Its four misses per scenario exclude the upper endpoint, accept only the minimum, remove a middle amount or accept only the endpoints. These are allowed by the fixture. The stronger requirement must be intentional. The comparison changes the requirement and checking method together.

Expanding the grammar increased validation coverage from 4 to 20 sentences. Both parsers deferred all 20 ambiguous validation sentences. The fixture has no language parser. For ambiguous bounds, inspect the four interpretations without selecting one using `node -e "console.table(require('./dist/review.js').contrasts('Accept payments between €2.50 and €50.00.'))"` after running the benchmark.

## Limits

The generator and phrases are public and were available during development. The split holds out numbers, with the same grammar and mutation types. Twenty shipping scenarios are reserved and excluded from scoring. The hashes detect accidental changes within this repository. There is no independent blind test.

Subject names are labels only. The experiment covers one decision family. It says nothing about checkout integration, real store policies, rounding, stacking, arbitrary English, or how often a person accepts a wrong rule. The prototype is separate from the released CLI and grants no owner approval.
