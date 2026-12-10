# Triage — Codex Security scan `22c1760c` (DayBreak), 2026-12-08

**Intake triage by the reviewing side (devmik3). It is not the project's response.** The columns that
belong to the owner — *Our position* and *Redeploy?* — are left open on purpose, with a
recommendation beside each. Nothing in the contracts, the scripts or the app was changed in this
round.

*Wording clarified 2026-12-09:* two sentences said the checks were "not run". They meant the scanner
did not re-run them. The team's own Foundry and Certora runs stand as recorded.

## Header

| | |
|---|---|
| Report | `../report/2026-12-08-codex-security-unsigned/report.md`, with `findings.json`, `scan-manifest.json`, `scan-bundle.tar.gz` and `SHA256SUMS` beside it |
| Received | 2026-12-08 · uploaded by devmik3 · hashes in `00-received.md` |
| Reviewer | Defence Factory / DayBreak (automated): `codex-security-plugin` 0.1.95, scan `22c1760c-72c0-4247-a41f-0d361274f406`, 2026-12-08 03:42–03:54 UTC |
| Commit reviewed | `b86df7b6d5f0823e303e2ffe02900a0516197445` — **equal to `git rev-parse main` on the day** |
| Addresses reviewed | **None.** The scan was offline and read no chain state; the report names no address. Compared with `DAYBREAK.md` §0 by us, below |

The commit matches the pin, so the verdicts attach to the source that is on chain:
`contracts/src/dmfGOLD.sol` and `dmfUSD.sol` are unchanged since `e211632`, `DmfZap.sol` since
`27f3d78`. The report says nothing about the deployed bytecode itself.

### What arrived, against what `DAYBREAK.md` §8 asked for

| Asked | Arrived |
|---|---|
| PDF and Markdown of the same report | Markdown only |
| Detached signature, key fingerprint | none — **unsigned** |
| `SHA256SUMS` from the reviewer | none; the one beside the report is ours, made on arrival |
| CertiK six-level severity, IDs `GOLD-01` / `ZAP-01` … | `high` / `medium`, no IDs. This file uses `DF-1`…`DF-3` in the report's order |
| Per-file checksums, deployed addresses, runtime bytecode hashes | not included |
| "What was re-run vs taken on trust" | Stated in the manifest: **the scanner re-ran nothing itself.** It did not re-run Foundry or Certora and read no chain state. That describes the scan, not the project: the team ran both, many times — Foundry in CI on every push and pull request, the Certora campaign (15 vault rules) on the cloud prover, which needs a key the scanner does not have. Those runs are recorded in `EVIDENCE.md` §B–C and the dossier, and the scanner read them. Finding 1 was replayed by the scanner as arithmetic; finding 2 cites our own recorded probe log |
| Fixes | **None.** Each finding has a remediation paragraph, a list of tests to write and preventive controls. There is no patch, no diff and no pull request |

So this is an **unsigned independent automated source review**. It is not an audit and must not be
described as one (`DAYBREAK.md` §9).

## Findings

| ID | Severity (theirs) | Severity (ours) | Contract · function | Reproduces? | Our position | Remediation | Redeploy? |
|---|---|---|---|---|---|---|---|
| DF-1 | high (confidence high) | *owner to set.* Suggested: **High for any new vault, not reachable on the two live vaults** | `dmfGOLD.sol:161-164` `buy()`, `:185-191` `burn()`, `:209-260` `_buyInternal()`, `:288-316` `_refundInternal()`; inherited by `dmfUSD.sol:34-37` | **yes** — `python3 audit/2026-11-defence-factory/intake/triage-2026-12-08-replay.py` gives attacker **+97,361**, victim **−97,629** atoms, the report's exact figures. Arithmetic replay only; a Foundry test of the sequence is **not run** | *open.* Suggested: `VALID, BOUNDED` | contract-level: a floor the vault enforces itself (virtual shares, or a permanent tail minted in the constructor). Documentation now: the recorded bound is wrong (below) | *open.* Suggested: **no** for the live vaults; **yes, by design** for any next generation |
| DF-2 | medium (confidence high) | *owner to set.* Suggested: unchanged from the 2026-11-28 disposition — hardening, not a live vulnerability | `DmfZap.sol:101-115` `setVenue()`, `:147-196` `zapAndMint()` | **yes, on record** — `audit/2026-11-28-codex-pr-7-8/logs/probe-pin-f60b531.txt` `test_D_donatedLpIsRedeemableByAnyCaller`. Not re-run today; `DmfZap.sol` has not changed since | *open.* Suggested: `VALID, BOUNDED` — **known**, same mechanism as PR #8 | contract-level: refuse `venue == tokenIn`, revert if `inputAfter < inputBefore` | *open.* Suggested: **no** for the live zap; adopt in the next zap |
| DF-3 | medium (confidence high) | *owner to set.* Suggested: Medium as a launch-process gap, no effect on what is deployed | `script/DeployZapOnly.s.sol:51-75`, `src/DeployGuards.sol:52-56`; the control it lacks is `script/DeployZapMainnet.s.sol:61-86` | **yes, by reading** — `DeployZapOnly.run()` never reads the dead-address balance; `requireSeeded` exists only in `DeployZapMainnet`. No test covers `DeployZapOnly` | *open.* Suggested: `VALID` — **new** | script-level: move `MIN_DEAD_TAIL` and the check into `DeployGuards`, call it from every mainnet launcher, add the 0 / 999 / 1,000 tests | **no** — a script and its tests; `contracts/src/DeployGuards.sol` is not deployed bytecode |

### DF-1 — known mechanism, new size

The mechanism is the one in `audit/2026-11-28-codex-pr-7-8/DISPOSITION.md` §2 (PR #7): a first buy
under 400 atoms pays no fee, so no dead share and no commission share is minted, and one holder owns
the whole supply. What is **new** is the size.

- The record says this is small: "+198 atoms (about $0.79)" (`dmfGOLD.sol:182`, `BRIEF.md:116`,
  `docs/12-security-review.md:177`) and "830 atoms … 0.083 %" (`DISPOSITION.md:83-86`,
  the dossier line 210).
- The report shows the 400-share burn floor does not cap it. The attacker buys, burns the new shares
  back to exactly 400 total supply, and repeats. Every commission conversion floors to zero, so the
  attacker still owns all 400 shares. One share is then worth about 102,000 atoms, a 204,724-atom
  deposit is minted **one** share, and the attacker refunds for a profit of 97,361 atoms —
  **47.7 % of the victim's deposit.** `buyWithMinShares` does not help a victim who quotes the
  already-moved price, because the honest quote is one share.
- The replay script confirms each step and both totals.

**The two live vaults are not in this state.** Chain reads through `scripts/monitor-celo-dmf.py`,
`forno.celo.org`, block 84,802,494, 2026-12-08, 24 checks, 0 alerts:

```
dmfGOLD 0xcD9E…aEf   supply 7,486        dead 1,000   accountedReserves 7,516 = token balance
dmfUSD  0x332d…7F0   supply 20,945,230   dead 1,000   accountedReserves 21,001,703 = token balance
```

The dead shares cannot be burned or refunded by anyone, so no caller can own the whole supply. The
report says the same in its counter-evidence. The replay's second run puts the same deposits against
a vault that starts with 1,000 dead shares: the attacker loses 29.3 million atoms. That is one
sequence, not a proof over all sequences; the standing evidence for the seeded shape is the
existing suite and the Certora rules. The team ran both; the scan read their recorded results and did
not re-run them.

The brief also names two guards in the app (`BRIEF.md:326`): it refuses a buy into an unseeded vault
and a buy that would lose more than 0.5 % to rounding. Both would stop the victim's buy in this
sequence. They were out of scope for the scan and were not re-checked in this triage, and they do
not protect anyone who calls the vault directly.

What this leaves for the owner:

1. **Correct the bound in the record.** `BRIEF.md`, the dossier, `DISPOSITION.md` and
   `docs/12-security-review.md` state a ceiling of a few hundred atoms. For an unseeded vault that is
   wrong, and so is "the manoeuvre pays nothing at any size" in `docs/12-security-review.md`.
   A dated correction note is enough; the NatSpec at `dmfGOLD.sol:182` cannot change without
   breaking the source-equals-deployed claim, so the correction has to say that the comment is
   superseded.
2. **State it as a limitation.** A vault of this code is safe only once the 1,000-share seed exists.
   The seed is a launch step, not a property of the contract.
3. **Next generation.** If a new vault is ever deployed, the floor belongs in the constructor. That
   is a redeploy decision with a new formal run, not a patch.

### DF-2 — known, and now closed for the live zap by the renounce

Same finding as PR #8, same probe, same numbers (6,256,096 LP consumed, 99,749 shares to the
caller). It needs the owner to allowlist a venue that is also a token. On the live zap that can no
longer happen:

```
DmfZap 0x4e91…Aa9e   owner 0x0000…0000 (renounced)
venueAllowed  Squid true · LI.FI true · XAUt0 false · dmfGOLD false · dmfUSD false · USDm false · 0x0 false
```

Two routers, no owner, so the allowlist is fixed. The 2026-11-28 disposition already recommends the
patch for the next zap; nothing in this report changes that.

### DF-3 — new, and it contradicts a sentence in the brief

`BRIEF.md:282` and `:325` say the deploy scripts and "the zap deploy refuse an unseeded vault". That
is true of `DeployZapMainnet` only. `DeployZapOnly` — rewritten on 2026-11-30 (`26b064f`) to
allowlist venues and renounce by default — runs on chain 42220 with only the shape checks in
`DeployGuards.requireZapLaunch`. It can publish and renounce a zap in front of an unseeded vault,
which is the state DF-1 needs.

It did not affect the live deployment: both live vaults are seeded. The fix is small and needs no
redeploy. Until it lands, `DeployZapOnly` should not be used on mainnet against a vault whose dead
balance has not been read first.

(`DAYBREAK.md` §0 also says `contracts/script/` is identical to the `047773d` snapshot. It is not:
this one script differs. Worth correcting in the same change.)

## Verdict

*Reviewing side's summary, for the owner to accept or replace.*

None of the three findings is reachable on the three live contracts as they stand on 2026-12-08:
both vaults hold the 1,000-share dead tail, and the zap's allowlist is two routers with the owner
renounced. Nothing has to be redeployed because of this report.

Two things are not fine as written. The repository understates DF-1: on a vault without the seed, a
first buyer can take close to half of a later deposit, not a few hundred atoms. And one mainnet
launch script (DF-3) does not check for the seed although the brief says the scripts do. Both are
fixed without touching `contracts/src/dmfGOLD.sol`, `dmfUSD.sol` or `DmfZap.sol`.

The safety of a deposit therefore rests on a launch step having been done, which it was, and not on
the vault code alone. That sentence belongs in the stated limitations.

## Ledger

Not written yet. `DF-1`, `DF-2` and `DF-3` need their lines in `findings/remediation-ledger.md` once
the owner has set a position on each; `DF-2` should point at the existing PR #8 record instead of
opening a second one.

## Still open after this triage

| What | Status |
|---|---|
| Owner's position and severity on DF-1, DF-2, DF-3 | **OPEN** |
| Foundry test of the DF-1 sequence (the report's first remediation test), on a fresh vault and on a seeded one, for both fee caps | **NOT RUN** — Foundry was not available where this triage was written |
| Correction notes for the DF-1 bound in `BRIEF.md`, the dossier, `DISPOSITION.md`, `docs/12-security-review.md` | **NOT DONE** |
| DF-3: shared seed guard, `DeployZapOnly` tests, the `BRIEF.md` and `DAYBREAK.md` §0 sentences | **NOT DONE** |
| Ledger lines; link from `docs/12-security-review.md` | **NOT DONE** — after the owner has read the report |
| A signed report, or a PDF, from DayBreak | **NOT RECEIVED** |
