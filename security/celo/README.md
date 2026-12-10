---
title: Celo security review, findings and verification record
description: "The independent AI source review of the Celo vaults and DmfZap, its four findings, what was verified against the live contracts, and what remains open."
audience: both
section: security
order: 2
date: 2026-12-10
---

# Celo security review, findings and verification record

**Document type: independent AI source review.** This is not a certified audit. No firm reviewed this
code under an engagement letter, no signature exists on any of it, and the reviewer — OpenAI's DayBreak
product, through Codex Security — cannot issue one. The word audit is not used for it anywhere in this
record, on purpose.

What follows is written for someone assessing the Celo deployment: what was reviewed, what was found,
what we proved about it ourselves, and what is still open. The original documents are published verbatim
beside this page, so nothing here has to be taken on trust.

## 1. Summary

Two rounds of an independent AI source review were run over the Celo contracts — `dmfGOLD`, `dmfUSD` and
`DmfZap` — on Celo mainnet (chain 42220). The first ran on 2026-12-08 and returned three findings: one
high, two medium. The retest on 2026-12-10 repeated the high and one medium, dropped the second medium
because it had been fixed, and raised one new low finding.

| Round | Findings | Notes |
|---|---|---|
| 2026-12-08 | DF-1 high, DF-2 medium, DF-3 medium | Unsigned, offline source review |
| 2026-12-10 retest | DF-1 and DF-2 repeated, DF-3 absent, DF-4 low new | The fix for DF-3 is cited as a control |

Neither finding that repeated is reachable on the three contracts as they stand on chain today. The one
medium that was a real defect in our launch tooling is fixed, with tests. The new low finding concerns
only a future launch and needs a sentence in the launch runbook rather than a code change.

Three things a reader should hold onto:

- The review read the source. It did not execute the test suite and did not read chain state. Everything
  this document says about behaviour on chain is our work, not the reviewer's.
- The contracts are immutable. Any code-level fix is a new deployment, a new seed and a fresh Certora
  run. Nothing here is a patch to what is live.
- A certified external audit remains a separate step that has not happened. Material prepared for such
  an engagement stays in DMF's private repository.

## 2. Scope

**In scope:** `dmfGOLD`, `dmfUSD` and `DmfZap` as deployed on Celo mainnet, their deploy scripts, and the
guards those scripts rely on.

**Out of scope:** the MiniPay mini-app, the web application, hosting, the Treasury and any off-chain
component, and the USDT or XAUt0 issuers themselves. The contracts are immutable, so this is a record
against a fixed source pin rather than a rolling review.

## 3. Findings

Severity words are the reviewer's own — high, medium and low, each with a stated confidence. Whether a
finding is **reachable** is a separate question, and it is the one that matters for anyone using the live
product. Each finding is marked with both.

| ID | Severity | Finding | Reachable on the live contracts? | Status |
|---|---|---|---|---|
| DF-1 | High | The first buyer of an unseeded vault can capture a later deposit | No. All three live contracts are seeded | Open by design. A deployment without a seed would need a code fix |
| DF-2 | Medium | The zap's venue can be pointed at the token being swapped in | No. The live zap has no owner and a fixed two-router list | Closed for the live zap. Hardening for the next one |
| DF-3 | Medium | The launch script `DeployZapOnly` does not check the dead-address seed that `DeployZapMainnet` requires | Not applicable to deployed code — a launch-time gap | Fixed in `bb03160`, with tests |
| DF-4 | Low | A refused seed is not covered by the launch runbook | Launch-only | Open. Needs a runbook sentence, no code |

### DF-1 — first buyer of an unseeded vault

**What the reviewer says.** In a vault that starts with no seed deposit, the first buyer can take a share
of a later, larger deposit by front-running the arithmetic. The report gives the captured amount.

**What we verified.** The arithmetic reproduces exactly, and we wrote it as a test:
`contracts/test/UnseededVaultCapture.t.sol`. On an unseeded vault the attacker gains **97,361 atoms** and
the victim loses **97,629**. On the live shape, where the vault is seeded before it is offered, the same
sequence is a **large loss for the attacker**.

**Our position.** A valid mechanism, bounded in practice. The finding proves the arithmetic of an unseeded
vault; it does not prove the live vaults are unseeded, and they are not. It matters for any future
deployment that skips the seed, which is why it is recorded as a real finding rather than dismissed.

### DF-2 — zap venue

**What the reviewer says.** The zap lets the caller name a swap venue, and nothing stops that venue from
being the token being swapped in, which can be turned into a loss.

**What we verified.** On chain the zap's owner is the zero address, so the venue list cannot be changed at
all. It holds exactly two routers. The mechanism was already known to us from the 2026-11-28 review, where
it was dispositioned as hardening rather than a live vulnerability.

**Our position.** Closed for the live zap by the renounce and the fixed list. Adopt the contract-level
guard — refuse `venue == tokenIn` — in the next zap, not this one.

### DF-3 — launch script guard

**What the reviewer says.** `DeployZapOnly` does not check the dead-address balance the way
`DeployZapMainnet` does, so a launcher could deploy without the seed the brief says the scripts enforce.

**What we verified.** True by reading: `requireSeeded` existed only in the mainnet launcher, and no test
covered `DeployZapOnly`.

**What changed.** The check moved into `DeployGuards` and is called from every mainnet launcher, and
`DeployZapOnly` is now tested at the launcher. That work landed in PR #14 (`bb03160`). The retest does not
re-raise it and cites the fix as a control.

### DF-4 — launch runbook

**What the reviewer says.** New in the retest, low. If a seed is refused at launch, the runbook does not say
what to do next.

**Our position.** Accepted. This is a documentation gap on a path that exists only before a deployment, and
it needs a sentence in the launch runbook rather than a code change.

## 4. Verification record

Everything in this section is DMF's own work, reproducible from the commands in our testing record. It is
listed with its limits, because a proof that is quiet about what it does not cover is worse than no proof.

| What | Result | Limit |
|---|---|---|
| Foundry suite | forge 1.5.1: **190 passed, 0 failed, 3 skipped**. CI's forge 1.10.1 prints four fewer because it counts five invariant suites once | The count moves with the toolchain version. A failure does not |
| Stateful invariants | Five properties, at 512×128 and a heavy 1024×512 | Does not assert allocation fairness |
| Fairness and views | 10 tests. A round trip does not profit; the views are fee-adjusted | Behavioural, not a proof |
| Live fork and replay | The fork pins code hashes. Replay re-executes **86 calls over 22 blocks** and matches the resulting state to the chain | Opt-in via `CELO_LIVE_FORK=1`; the replay window is dated |
| Certora, vault | **15 rules unsat**, each with a sat sanity witness. A sixteenth rule is not counted because its own sanity check fails | State bound 2^80; `feeCap` is an unlinked immutable |
| Certora, zap | Three rules: only the owner curates, the reserve vault and zap cannot be listed, an unlisted venue reverts | The owner on chain is zero, so the list cannot change |
| Certora, zap value flow | `keepsNothing`, `forwardsEveryShare` and `meetsTheCallersFloors` are **UNPROVEN** | The prover does not execute `VAULT.buy`. These must not be cited as proved |
| Halmos | Two buy properties proved | Refund, round trip, burn and buy-mints returned no verdict — a budget result, not a disproof |
| Slither | 27 High/Medium findings under `src/`, each dispositioned | Detector severity is not economic severity. None sits on a money path |
| Semgrep and Gitleaks | 26 Semgrep hits triaged; Gitleaks over 314 commits found no key | A point in time |
| Bytecode identity | The masked local sha256 equals the masked chain sha256 for all three contracts | Re-run after any source change. A change to the vault is a redeploy |

## 5. What is still open

| Item | State |
|---|---|
| DF-4: a runbook sentence for a refused seed | Not done. We accepted the finding; it is a documentation change |
| The owner's recorded severity for DF-4, and its ledger line | Open |
| The dmfUSD fee-cap test measures a run where the attacker loses | Open. A test and wording point; no effect on the live contracts |
| A signed report, or even a PDF, from DayBreak | Not received, twice. DayBreak cannot sign, so this will not change |
| A certified external audit by a named firm | Not done. This review is not one and does not stand in for one |
| The health monitor — 28 read-only checks | Written and green, but nothing schedules it |

## 6. Integrity of the published documents

Both deliveries are published beside this page as archives, exactly as received, each holding the report,
the machine-readable findings, the scan manifest, the scan bundle and the scanner's own `SHA256SUMS`. To
check that nothing was edited:

```console
cd security/celo/reports
sha256sum -c SHA256SUMS.txt                    # the archives against this repository

unzip -q 2026-12-10-codex-security-unsigned.zip -d /tmp/daybreak-1210
cd /tmp/daybreak-1210 && sha256sum -c SHA256SUMS   # the files inside, against the scanner's manifest
```

- [2026-12-08 delivery](reports/2026-12-08-codex-security-unsigned.zip)
- [2026-12-10 retest delivery](reports/2026-12-10-codex-security-unsigned.zip)
- [DMF's triage of both rounds](reports/triage.zip)

Every file inside was copied byte-for-byte from the private repository and verified against its original
on 2026-12-10. The raw material is left exactly as received, so this document can be checked against the
originals rather than believed.

It is kept in archives rather than as loose markdown for a plain reason: the site's support assistant
indexes every markdown file in this repository, and scanner output should not become something a retail
user can prompt out of a chat window. The readable account is this page; the evidence is one download
away.

For the rest of the verification record — Certora, invariants, the live-fork and replay runs — see
[Security and Assurance](../security-and-assurance.md).

## 7. What this document is not

It is not an audit, and it does not claim a clean bill of health. It records an unsigned, automated source
review, what we could and could not verify ourselves, and the findings that remain open or bounded. Where a
claim would need a signature to be worth more, it is marked as what it is.
