# Roadmap

## [v0.3 · Beyond checkout](https://github.com/Dj-Shortcut/Promise/milestone/1)

The first milestone is a reusable checker that can demonstrate a failure outside the record store. A second adapter must work without changing the checker. A passing result must identify the domain it covers.

| Work | Acceptance criterion |
| --- | --- |
| [Extract a reusable finite-domain checker](https://github.com/Dj-Shortcut/Promise/issues/1) | Share enumeration reporting between checkout and another domain. Preserve all checkout examples and reject malformed results. |
| [Specify versioned rule contracts](https://github.com/Dj-Shortcut/Promise/issues/2) | Define integer units, domain bounds, rule IDs and schema validation. Reject unknown versions and add valid and invalid fixtures. |
| [Generate Lean statements for supported rules](https://github.com/Dj-Shortcut/Promise/issues/3) | Start with integer thresholds. Compare generated statements against reviewed fixtures, reject unsupported expressions and run Lean in CI. |
| [Package a standalone CLI](https://github.com/Dj-Shortcut/Promise/issues/4) | Test a clean install from a packed archive. Include documented exit codes for pass, failure, unknown and invalid input. |
| [Explain and replay counterexamples](https://github.com/Dj-Shortcut/Promise/issues/5) | Show the actual input, expected and observed behavior, units and a replay command for both examples. |
| [Verify a second domain with a clip-duration adapter](https://github.com/Dj-Shortcut/Promise/issues/6) | Compare selection and processing boundaries in milliseconds using synthetic data. Document the distinction between fixture tests and integration with a real application. |
| [Publish release criteria and contributor instructions](https://github.com/Dj-Shortcut/Promise/issues/7) | Document local checks, evidence labels, issue templates and a reproducible release checklist. |

For the duration example, a selector accepts a 3,000 ms clip while processing needs 3,120 ms. The report should show exactly which durations slip through and what happens after repair. Synthetic fixtures establish behavior only for the example.

## Research after v0.3

See the [review flow](docs/review.md) and [translation design](docs/translation.md). These are research deliverables, not implemented product features.

- [Review ambiguous requirements](https://github.com/Dj-Shortcut/Promise/issues/8) using contrasting examples. Require explicit review when a proposed fix weakens a contract.
- [Explore TypeScript and agent integrations](https://github.com/Dj-Shortcut/Promise/issues/9) with an explicit unsupported subset and independent verification.

## Release policy

Keep finite checks, differential tests and kernel-checked theorems distinguishable in reports. Unsupported rules and missing evidence cannot clear a release gate. Follow the [release checklist](CONTRIBUTING.md) and publish known limitations alongside each release.
