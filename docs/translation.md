# TypeScript translation and agent boundary

Design decision for issue #9. Keep general TypeScript translation out of v0.3. The current bridge runs Rust/Wasm and can enumerate supplied callback results. A TypeScript type annotation provides no proof of the function body.

## Proposed first supported fragment

One standalone synchronous function, one number parameter, one boolean return expression. Require an independently reviewed v1 unit and domain. Only accept conjunctions of comparisons between the parameter and nonnegative safe decimal integer literals. Include only fully validated JSON inputs from that domain. No implicit coercion, casts, getters, references to enclosing variables, arithmetic, mutation, imports, callbacks or external effects. Reject the entire file on unsupported syntax, parse errors or unexpected declarations. Do not execute arbitrary submitted code.

| Predicate on integer x | Closed interval before clipping |
| --- | --- |
| x >= k | [k, domain max] |
| x > k | [k + 1, domain max] |
| x <= k | [domain min, k] |
| x < k | [domain min, k − 1] |
| x === k | [k, k] |

Parse decimal tokens without rounding. Intersect bounds using exact integer arithmetic before converting to the supported range. Reject negative zero, fractional notation, non-finite numbers, unsafe values and empty intervals. Keep the original bounds for diagnostics. A strict comparison at zero must never wrap around.

## Independent cross-checks

For a clip predicate accepting x >= 3000, the interval is [3000,15000]. The reviewed requirement is x >= 3120 on accepted inputs. The first failing input is 3000. Replacing the predicate with x > 3119 yields [3120,15000]. In a future translator, independently interpret the restricted AST for every input and compare its boolean vector with the interval. Require the exact reviewed contract and separately check generated Lean obligations. Neither comparison proves equivalence to a running web application.

Test both boundaries, singleton intervals, reversed endpoints, zero, MAX_SAFE_INTEGER, malformed input, shadowing, ignored comments and injected extra statements. Reject an AST outside the fragment before translation. An unsupported function is never a successful proof.

## Agent interface proposal

Use structured data with the exact source revision, reviewed manifest ID, checker version, domain, method, result and counterexample. An agent may propose an edit and request verification. It cannot change the approved baseline or mark a result verified. Never execute a replay string from an agent. Reconstruct arguments from validated data. Require a separate CI job to rerun checks from the reviewed commit and compare artifact digests before release.

Expose finite pass, Lean-checked model, violation, unknown, unsupported and invalid input separately. Treat missing evidence, unreachable branches, digest mismatches and timeouts as blocking. Never report a source-level proof when only a generated model passed.
