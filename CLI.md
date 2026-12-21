# Promise CLI · 0.3

Build from source with stable Rust and Bash using `bash scripts/package.sh`. The script makes a native archive under dist, checks its SHA-256 digest and tests a fresh extraction. Use a matching OS and CPU. From the directory containing the archive and checksum, run these commands with the matching filenames.

    shasum -a 256 -c promise-PLATFORM.tar.gz.sha256
    mkdir promise-kit
    tar -xzf promise-PLATFORM.tar.gz -C promise-kit
    cd promise-kit
    export PATH="$PWD:$PATH"
    promise demo
    promise duration 3000
    promise duration 3120

The first two demos deliberately exit 1. The standalone executable requires neither Node nor Lean for finite checks. To run a custom checkout, supply the path to a candidate or JSON export. With no arguments Promise looks for candidate.json in the current directory. Append --html to a finite check for an HTML report.

| Code | Finite checks |
| --- | --- |
| 0 | All rules passed |
| 1 | At least one failure, even if another rule is uncovered |
| 2 | Invalid input, invocation or failed replay request |
| 3 | No failure, but at least one uncovered rule |

## Reproduce a failure

Each failing CLI rule includes an example and evidence.replay. The command recomputes the original finite domain and selects the same representative failure. Use the same binary version. No saved result is trusted.

- `promise replay checkout 2 50 5000 499 7` reproduces rule 2 at a 50% cap, 5,000 cent threshold, 499 cent fee and fault mask 7. Bit zero is the first fault in the demo. Quantities use catalog order and coupon masks 0, 1, 2 and 3 mean none, first, second or both. Two €50 records receive €60 off instead of at most €50.
- `promise replay duration 3000` selects a 3,000 ms clip where 3,120 ms are required. The fixture covers every integer millisecond from 0 to 15,000. It does not access a video application.

## Generate and check Lean statements

    promise lean contracts/clip.json ms 3120 15000 > Clip.lean && lean Clip.lean
    promise lean contracts/payment.json cent 250 5000 > Payment.lean && lean Payment.lean

Use Lean 4.36.0. Generation exit 0 means source was emitted. Only a successful Lean run checks the proof. Compare the statements with the reviewed examples under proofs. The adapter accepts exactly the inclusive interval LOW through HIGH in the declared unit. Each theorem requires a witness for its branch and proves the comparison over the contract domain. An impossible branch or a wrong threshold produces a failing Lean file. Unsupported syntax or a mismatched unit exits 2 before generation.

This demonstrates the interval model. It does not prove a callback implements that interval, that the contract captures human intent, or that a deployed application enforces it.

## Compare two decision contracts (unreleased)

    promise diff contracts/payment.json contracts/payment-revised.json

The example exits 1. At 5,001 cents the baseline requires rejection and the revision allows either decision. Check whether the shop intended that change. To check the actual implementation, run the [adapter checks](contracts/README.md) separately.

The command compares v1 rules over every integer in a shared domain. Each inclusive range lists the old and new local constraints (`must_accept`, `must_reject`, or `either`). Global coverage is reported separately. Every branch with rules must run at least once. Changing that requirement triggers review even if no local constraint changes.

- Exit 0 means the local constraints and required coverage match. IDs, rule order and redundant comparisons can differ.
- Exit 1 requests review. A change can be intentional. The command never approves a revision or overwrites the baseline.
- Exit 2 stops comparison for invalid inputs, different units or bounds, impossible coverage or contradictory rules.

Use a separately trusted baseline. This finite Rust comparison does not authenticate the files, infer intent or generate a Lean proof.
