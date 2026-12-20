# Promise

**Can two valid coupons break a checkout?** Try both 30% codes on a €100 cart. The store promises a 50% discount cap. The first implementation takes €60 off.

Promise finds that cart, shows you how to reproduce it, and checks the repair. This small vinyl store demonstrates how a Lean 4 proof and an exhaustive JavaScript check can answer different questions about the same business rules.

[Try the live demo](https://dj-shortcut.github.io/Promise/Promise.html) · [Download the interactive demo](https://github.com/Dj-Shortcut/Promise/raw/refs/heads/main/Promise.html) · [Watch the 16-second demo](demo/Promise-test.mp4) · [Read the Lean proof](Checkout.lean)

[![Shortcut Records checkout showing a failed rule and a cart that reproduces it](demo/checkout.jpg)](demo/Promise-test.mp4)

## Try it in a minute

Use the live demo or open the downloaded **Promise.html** in a browser. Everything runs locally. No account, server or payment details required.

1. Click **Verify application**. Two of five rules pass.
2. Click **Replay** next to a failure. The store loads the exact cart and coupons that triggered it.
3. Click **Apply example fix**. This switches off the seeded bugs and repeats the check. All five rules pass under the default contract.
4. Turn on **Exclude exact threshold**. Replay the failure to see why a single comparison matters at €50.

The browser lets you change the discount cap, shipping threshold and fee. **Export JSON** saves the active settings, failure counts and examples. Reloading resets the demo.

## Three failures you can reproduce

| Cart | Broken checkout | Contract |
| --- | --- | --- |
| €100 with WELCOME30 and VIP30 | €60 off | At most €50 off |
| €50 without coupons | €4.99 shipping | Free shipping |
| €60 with one 30% coupon | Free shipping | €4.99 shipping on the €42 subtotal |

## What is actually verified?

**Lean checks the repaired mathematical model.** [Promise.checkoutRules](Checkout.lean) covers natural-number amounts in cents, with a discount cap from 0 to 100 percent. It proves that the discount cannot exceed the gross amount, totals balance, the cap holds, both shipping branches respect the discounted subtotal for nonempty carts, and a zero gross amount blocks checkout. A separate theorem refutes the uncapped calculation on a €100 cart.

**Node compares the implementations.** [lean-check.js](lean-check.js) checks the expected axioms and compares six fields from the executable Lean model and the repaired JavaScript checkout at the default settings. Five titles with six quantities each and four coupon combinations give **6⁵ × 4 = 31,104 cases**. The [build report](proof-report.json) records the Lean version, assumptions and input hashes.

**The browser checks JavaScript only.** It uses the same [checkout function](engine.js) as the cart. A failing input blocks the demo gate. If no input exercises a rule, the result is UNKNOWN and approval stays blocked.

The theorem starts with a gross amount and coupon count. Catalog pricing, coupon decoding, JavaScript execution, the interface and payment processing are outside the proof. Matching every demo case gives finite evidence of agreement. Promise does not verify arbitrary websites or enforce production deployments.

## Run the checks yourself

Install [Node.js 22+](https://nodejs.org/) and [elan](https://github.com/leanprover/elan). The [toolchain file](lean-toolchain) selects Lean 4.14.0. There are no npm dependencies.

```sh
git clone https://github.com/Dj-Shortcut/Promise.git
cd Promise
npm test
```

This checks the Lean proofs, compares the two implementations, runs regression tests, rebuilds the offline demo and exercises the UI handlers with a DOM stub. The [CI workflow](.github/workflows/verify.yml) checks the repaired [candidate](candidate.json). The interactive tutorial deliberately starts with three faults enabled.

For a faster JavaScript-only check, run the CLI against a fixture or an exported report.

```sh
node cli.js broken.json
node cli.js candidate.json --html > report.html
```

The first command deliberately exits with status 1. The second exits with status 0. The CLI recomputes results from the contract and fault switches. It ignores previously recorded verdicts.

## Contributing

See the [v0.3 roadmap](ROADMAP.md) and [contributor guide](CONTRIBUTING.md).

Found a case we missed? Open an issue with the cart, coupons, expected result and exported JSON. For a new rule, include a failing example, a regression test and a description of which part Lean should prove. Edit [index.html](index.html) and [engine.js](engine.js), then run `npm test` to regenerate the standalone page.

## License

Promise is released under the [MIT License](LICENSE).

## Decision contracts

[Write a v1 contract](contracts/README.md) for a single integer input. Compare a decision function against rules in milliseconds, cents or counts.

## Second example · Clip duration

Run `node duration.js 3000` to reproduce a synthetic boundary failure. Selection accepts a 3,000 ms clip but processing requires 3,120 ms. All 120 integer durations from 3,000 through 3,119 fail. Run `node duration.js 3120` to check the repair. A minimum above 15,000 leaves no selected clips and returns UNKNOWN.

This example enumerates 0–15,000 ms inclusive in 1 ms steps. It checks a single implication, so a stricter selection threshold can also pass. It has no Lean proof or connection to a production application.

Both demos use [checkFinite](finite.js). A trusted adapter supplies a finite iterable, unique labels and a synchronous evaluation function returning one boolean per rule or null when inapplicable. The checker counts each failure and retains the first lowest-ranked example. Adapters own domain coverage and must supply stable snapshots.
