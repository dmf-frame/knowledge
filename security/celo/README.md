---
title: Celo security reviews, Daybreak 2026-12-08 and 2026-12-10
description: "Two OpenAI Daybreak (Codex Security) source reviews of the Celo vaults and DmfZap, published verbatim with DMF's triage of each, and what stands after them."
audience: both
section: security
order: 2
date: 2026-12-10
---

# Celo security reviews, Daybreak 2026-12-08 and 2026-12-10

The Celo contracts — `dmfGOLD`, `dmfUSD` and `DmfZap` — were put through two rounds of an OpenAI
DayBreak (Codex Security) source review: one on 2026-12-08 and a retest on 2026-12-10. Both are
published here exactly as they were received, together with DMF's own triage of each round, so that
anyone assessing the deployment can read the original documents rather than a summary of them.

## What these documents are, and what they are not

They are an **independent AI source review, unsigned and offline**. The model read the contracts; it did
not run the test suite, it did not read chain state, and it did not sign anything. No firm reviewed this
code under an engagement letter, and no signed report exists — DayBreak is a defender product and cannot
issue one, which is why this page does not use the word audit for it.

A certified external audit, with a named firm's signature, is a separate step that has not happened.
Material prepared for such an engagement stays in DMF's private repository until a firm is engaged.

## Findings

| ID | Severity reported | Subject | DMF position |
|---|---|---|---|
| DF-1 | high | First buyer of an unseeded vault captures a later deposit | Valid mechanism, bounded. It needs a vault that starts without a seed; not reachable on the live vaults as deployed |
| DF-2 | medium | Zap venue can be pointed at the token being swapped in | Hardening, known since the 2026-11-28 review. The live zap is fixed to two routers with no owner, so the venue cannot be changed |
| DF-3 | medium | `DeployZapOnly` did not check the dead-address seed that `DeployZapMainnet` requires | Valid, and a launch-process gap rather than a contract defect. Fixed with tests in PR #14 (`bb03160`) |
| DF-4 | low | A launch runbook gap for a refused seed | New in the retest, concerns only a future launch, needs a runbook sentence rather than code |

The retest repeated DF-1 and DF-2 because the deployed source cannot change, and dropped DF-3 because the
fix landed. A third pass over the same source would repeat DF-1 and DF-2 again; it is worth running only
after a change to the contracts or their deploy scripts.

## The documents

Each round is a directory holding the report exactly as received:

- `report.md` — the full written report
- `findings.json` and `scan-manifest.json` — the machine-readable findings and the scan parameters
- `scan-bundle.tar.gz` — the bundle the scanner produced
- `SHA256SUMS` — the scanner's own hashes for the files above

DMF's triage of each round sits beside them. These are DMF's words, not the reviewer's: they record what
was reproduced, what was accepted, and what was left open.

- [2026-12-08 round](reports/2026-12-08-codex-security-unsigned/report.md), with
  [triage of 2026-12-08](reports/triage-2026-12-08-codex-security.md)
- [2026-12-10 retest](reports/2026-12-10-codex-security-unsigned/report.md), with
  [triage of 2026-12-10](reports/triage-2026-12-10-codex-security.md)

## How to check that nothing was edited

Each directory carries the scanner's `SHA256SUMS`. Compare it against the files here:

```console
cd security/celo/reports/2026-12-10-codex-security-unsigned
sha256sum -c SHA256SUMS
```

Every file here was copied byte-for-byte from the private repository. The copies were verified with
`sha256` against their originals on 2026-12-10, and the hashes match the `SHA256SUMS` the scanner
produced.

## What is not published here

- Any signed audit report, because none exists.
- The material prepared for a certified engagement, and the internal remediation ledger. Those stay in
  DMF's private repository.
- The zap fee-recipient material, which is deliberately kept out of public documents.

For the rest of the verification record — Certora rules, invariant testing, the live-fork and replay
runs — see [Security and Assurance](../security-and-assurance.md).
