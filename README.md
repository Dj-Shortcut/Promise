# Promise

**Can two valid coupons break a checkout?** Try both 30% codes on a €100 cart. The store promises a 50% discount cap. The first implementation takes €60 off.

Promise finds that cart, shows you how to reproduce it, and checks the repair. This small vinyl store demonstrates how a Lean 4 proof and an exhaustive Rust check can answer different questions about the same business rules.

[Try the live demo](https://dj-shortcut.github.io/Promise/Promise.html) · [Download the interactive demo](https://github.com/Dj-Shortcut/Promise/raw/refs/heads/main/Promise.html) · [Watch the 16-second demo](demo/Promise-test.mp4) · [Read the Lean proof](Checkout.lean)

[![Shortcut Records checkout showing a failed rule and a cart that reproduces it](demo/checkout.jpg)](demo/Promise-test.mp4)

## Standalone CLI

[Install, replay a failure and generate Lean statements](CLI.md). The [verification workflow](https://github.com/Dj-Shortcut/Promise/actions/workflows/verify.yml) packages binaries for Linux and macOS. Run `promise demo` to see the three checkout failures or `promise duration 3000` to reproduce a short clip. Both examples work offline without a server.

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

**Node compares the implementations.** [lean-check.js](lean-check.js) checks the expected axioms and compares six fields from the executable Lean model and the repaired Rust checkout compiled to WebAssembly at the default settings. Five titles with six quantities each and four coupon combinations give **6⁵ × 4 = 31,104 cases**. The [build report](proof-report.json) records the Lean version, assumptions and input hashes.

**The browser runs finite checks in WebAssembly.** It uses the same [checkout function](src/checkout.rs) as the cart. A failing input blocks the demo gate. If no input exercises a rule, the result is UNKNOWN and approval stays blocked.

The theorem starts with a gross amount and coupon count. Catalog pricing, coupon decoding, Rust and WebAssembly execution, the interface and payment processing are outside the proof. Matching every demo case gives finite evidence of agreement. Promise does not verify arbitrary websites or enforce production deployments.

## Run the checks yourself

Install [Node.js 22+](https://nodejs.org/) and [elan](https://github.com/leanprover/elan). The [toolchain file](lean-toolchain) selects Lean 4.36.0. Install stable Rust with rustup. TypeScript and Playwright are development dependencies. The standalone HTML embeds the compiled Rust engine and requires no installation.

```sh
git clone https://github.com/Dj-Shortcut/Promise.git
cd Promise
rustup target add wasm32-unknown-unknown
npm ci
npm test
```

This checks the Lean proofs, compares the two implementations, runs regression tests, rebuilds the offline demo and exercises the UI handlers with a DOM stub. The [CI workflow](.github/workflows/verify.yml) checks the repaired [candidate](candidate.json). The interactive tutorial deliberately starts with three faults enabled.

To use just the native Rust CLI, build with Cargo. Node and Lean are only required for the full verification pipeline. Run from the repository root.

```sh
cargo build --release --locked
./target/release/promise broken.json
./target/release/promise candidate.json --html > report.html
```

The broken fixture exits with status 1, the clean fixture exits with status 0, invalid input exits with status 2, and uncovered rules without failures exit with status 3. The CLI recomputes results from the contract and fault switches. It ignores previously recorded verdicts.

## Contributing

See the [v0.3 roadmap](ROADMAP.md) and [contributor guide](CONTRIBUTING.md).

Found a case we missed? Open an issue with the cart, coupons, expected result and exported JSON. For a new rule, include a failing example, a regression test and a description of which part Lean should prove. Edit the [template](web/template.html), [TypeScript UI](web/ui.ts) or [Rust checkout](src/checkout.rs), then run `npm test` to regenerate the standalone page.

## Research notes

[Reviewing ambiguous requirements](docs/review.md) and [TypeScript translation boundaries](docs/translation.md) describe proposed designs. Neither feature is enabled.

## License

Promise is released under the [MIT License](LICENSE).

## Decision contracts

[Write a v1 contract](contracts/README.md) for a single integer input. Compare a decision function against rules in milliseconds, cents or counts.

## Second example · Clip duration

Run `./target/release/promise duration 3000` to reproduce a synthetic boundary failure. Selection accepts a 3,000 ms clip but processing requires 3,120 ms. All 120 integer durations from 3,000 through 3,119 fail. Run `./target/release/promise duration 3120` to check the repair. A minimum above 15,000 leaves no selected clips and returns UNKNOWN.

This example enumerates 0–15,000 ms inclusive in 1 ms steps. It checks a single implication, so a stricter selection threshold can also pass. Lean checks the [repaired interval model](proofs/Clip.lean). The finite check remains a separate test of a synthetic fixture.

Both demos use [Rust rule aggregation](src/lib.rs). The former internal finite.js API has been removed. The Node contract adapter forwards decisions to Rust via WebAssembly. The checker counts each failure and retains the first lowest-ranked example. Adapters own domain coverage and must supply stable snapshots.


## Build and verification boundaries

- [Rust](src/) implements the checkout, contract validation, rule evaluation and native CLI. Release builds check integer overflow.
- [TypeScript](web/bridge.ts) calls the same crate via a synchronous WebAssembly interface. Node entry points remain available after the build.
- The checkout model is checked by Lean. The default Wasm checkout is compared with Lean on all 31,104 inputs. The native CLI and Wasm reports are compared across all 64 fault settings. These comparisons do not prove compiler correctness.
- Run `npm run test:browser` with Google Chrome installed to exercise offline replay and repair on two viewport sizes. CI runs this after rebuilding. The video shows the original checkout interaction.

## Research

See the [automated interval benchmark](benchmark/README.md) for reproduction steps, results and limits.
