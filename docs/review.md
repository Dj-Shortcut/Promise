# Reviewing a promise before proving it

Design proposal for issue #8. This describes a future review flow. The current CLI accepts an explicit contract and does not infer one from text or enforce approvals.

## Walkthrough

A shop owner asks “Accept payments between €2.50 and €50.” Show the original sentence beside the two smallest cases where plausible interpretations disagree.

| Amount | Both endpoints included | Both excluded |
| --- | --- | --- |
| €2.49 | Reject | Reject |
| €2.50 | Accept | Reject |
| €2.51 | Accept | Accept |
| €50.00 | Accept | Reject |
| €50.01 | Reject | Reject |

Ask separately whether to include each endpoint. Then ask “Must every amount inside the range be allowed, or can some be rejected?” A rule restricting accepted amounts does not guarantee availability. Our payment fixture lets a merchant reject €10 while accepting €2.50. That is a valid counterexample to the stronger interpretation. Never silently choose the stronger claim.

1. Preserve the wording, owner, currency, rounding, out-of-range policy and proposed decisions. Mark unresolved answers as open. Reject fractional cents until the owner selects a rounding rule.
2. Enumerate the symmetric difference of proposed decision functions across the declared domain. Show each contiguous range of disagreement with its first and last inputs. For large sets show the count and require review of the remaining ranges. Add hand-picked examples independent of both proposals.
3. Render the actual rule tree in deterministic sentences. Include accepted and rejected branches, units, domain bounds, untested behavior and a human-readable example for each. If v1 cannot express a requirement, mark it unsupported. For example, v1 cannot directly express an interval disjunction in one rejected-branch comparison.
4. Approval applies to a particular revision. Bind the original request, answers, exact contract bytes, adapter, unit assumptions and checker version in a reviewed manifest. Keep that baseline on a protected branch with an owner separate from the implementing agent.
5. On each change, compare against the protected baseline. Flag removed IDs, domain narrowing, changed units, new exclusions and changed examples. Recompute the set of decisions permitted for each input by each revision. A newly permitted outcome is a potential weakening. A new restriction can also remove intended behavior. Either change requires a fresh review.
6. Block if a rule is unreachable, the baseline is missing, the model contradicts an approved example, the check times out or consent is stale. Keep earlier revisions and explanations. Only the owner can approve a replacement. A green mathematical check alone cannot approve intent.

## Acceptance experiment

Give independent reviewers the original request plus the rendered examples. Include hidden mutations such as replacing ≥ with >, dropping the upper bound, changing cents to whole currency and rejecting every payment. Record false approvals, missed ambiguities, correct abstentions and review time separately. Hold out examples by business scenario. Reject a release that approves a weakened contract in the regression suite. No user study has been conducted.
