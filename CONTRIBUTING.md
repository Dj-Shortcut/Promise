# Contributing to Promise

Start with a small reproducible rule. For checkout, include quantities in catalog order, coupon codes, contract settings and the expected amount in cents. For another domain, specify units and the exact range of inputs. Use synthetic data only.

## Before opening a pull request

1. Install stable Rust and the wasm32-unknown-unknown target. Run `npm ci`. Use Node 22 or newer and Lean 4.14.0 as pinned in lean-toolchain.
2. Run `npm run build && node test.js` while iterating and `npm test` before submitting. Check the generated HTML and report diff. Never update report hashes by hand.
3. Include a failing example, a repaired example and at least one boundary case. Document changes to the input domain or approved rules separately from code fixes.
4. Describe which statements Lean proves, which inputs were enumerated and which integrations remain untested. An uncovered rule must block approval.

## Release checklist

- Run the full suite from a clean checkout and confirm the broken fixture exits 1.
- Review theorem statements and axioms. Rebuild the demo and check replay, reset, export and repair.
- Compare the packaged files with the reviewed commit. Smoke-test installation in an empty directory.
- Link the CI run, supported domains, known limits and any contract changes in the release notes.
