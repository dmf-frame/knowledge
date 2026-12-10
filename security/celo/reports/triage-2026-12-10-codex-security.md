# Triage — Codex Security scan `b1ff2bb5` (DayBreak), 2026-12-10

**Intake triage by the reviewing side (devmik3). It is not the project's response.** The columns that
belong to the owner — *Our position* and *Redeploy?* — are left open, with a recommendation beside
each. Nothing in the contracts, the scripts or the app was changed in this round.

This is the **second** scan. It was run to retest the first one
(`triage-2026-12-08-codex-security.md`) after the fixes in PR #14 reached `main`. Finding IDs continue
from that file: `DF-1`…`DF-3` keep their meaning, and the one new finding is `DF-4`.

## Header

| | |
|---|---|
| Report | `../report/2026-12-10-codex-security-unsigned/report.md`, with `findings.json`, `scan-manifest.json`, `scan-bundle.tar.gz` and `SHA256SUMS` beside it |
| Received | 2026-12-10 · uploaded by devmik3 · hashes in `00-received.md` |
| Reviewer | OpenAI DayBreak (Codex Security): `codex-security-plugin` 0.1.95, scan `b1ff2bb5-5914-4b4c-9354-c04a6091c04a`, 2026-12-10 01:40–01:57 UTC |
| Commit reviewed | `bb0316036760a920bef23e8a82bf92831e664571` — **equal to `git rev-parse origin/main` on the day** |
| Scope | The same 14 paths as the first scan; they now resolve to 92 files (90 on 2026-12-08) |
| Addresses reviewed | **None.** The scan was offline and read no chain state. Chain state was read by us, below |

`contracts/src/dmfGOLD.sol` and `dmfUSD.sol` are still unchanged since `e211632`, and `DmfZap.sol`
since `27f3d78`, so findings against those three files attach to the source that is on chain.

### What arrived, against what `DAYBREAK.md` §8 asked for

| Asked | Arrived |
|---|---|
| PDF and Markdown of the same report | Markdown only |
| Detached signature, key fingerprint | none — **unsigned** |
| `SHA256SUMS` from the reviewer | none; the one beside the report is ours, made on arrival |
| Finding IDs (`GOLD-01` / `ZAP-01` …), six-level severity | `high` / `medium` / `low`, no IDs |
| "What was re-run vs taken on trust" (§8.1 item 10) | Stated in the manifest: *"Static offline review only; no builds, tests, scripts, application code, chain calls, or external services were executed."* The scanner read the team's recorded Foundry and Certora results and the checked-in tests; it did not re-run them. That describes the scan, not the project |
| Fixes | **None.** Remediation text, tests to write and preventive controls. No patch, no diff |

So this is an **independent AI source review, unsigned and offline** — the same kind of document as
the first one. It is not an audit and is not described as one (`DAYBREAK.md` §8.3, §9).

## What changed between the two scans

| First scan (`b86df7b`) | Second scan (`bb03160`) | Reading |
|---|---|---|
| DF-1, high — first buyer of an unseeded vault | Finding 1, high — same | **Expected.** The vault source is the deployed source and cannot change |
| DF-2, medium — `venue == tokenIn` on the zap | Finding 2, medium — same | **Expected**, same reason |
| DF-3, medium — `DeployZapOnly` had no seed check | **Not reported** | **Retest passed.** The scanner's work log has the surface "verify every launcher applies seed, venue, chain, and key-separation checks before broadcast", and the report now cites `DeployGuards.requireSeeded` (`DeployGuards.sol:89`) as an existing control. It gives no explicit "resolved" line; the absence is the result |
| — | Finding 3, low — deploy-to-seed window | **New angle on a known gap** → `DF-4` |

The scanner also considered and dropped three other things (from `scan-bundle.tar.gz`):

- *Refund accounting does not measure a sender-paid transfer fee* — **rejected by the scanner**: no
  caller can choose the reserve token, mainnet scripts pin fee-free XAUt0 / USDT, issuer behaviour is
  out of scope. Kept by it as hardening only.
- *CI, scripts, fixtures, credentials* — **no issue found**: no untrusted CI path to deployment
  authority, no real embedded credential. It notes tag pinning in CI as hardening only.
- *Tests and formal specs* — **no issue found**: it repeats that the unproven zap value-flow rules
  are an assurance gap, which the dossier already says (R-2).

## Findings

| ID | Severity (theirs) | Severity (ours) | Where | Reproduces? | Our position | Remediation | Redeploy? |
|---|---|---|---|---|---|---|---|
| DF-1 | high (confidence high) | unchanged from the ledger: **High for any unseeded vault; not reachable on the live two** | `dmfGOLD.sol:113-132`, `:161-164`, `:185-191`, `:213-235`, `:294-316` | **yes** — same figures as before (+97,361 / −97,629 atoms). The report now cites the team's own test, `contracts/test/UnseededVaultCapture.t.sol:121-145`, which CI runs | ledger: `VALID, BOUNDED` — **known**, nothing new | unchanged: a floor the contract enforces itself, in a next generation | **no** for the live vaults |
| DF-2 | medium (confidence high) | unchanged: Medium, **closed on the live zap** | `DmfZap.sol:100-115`, `:147-196` | **yes, on record** — the 2026-11-28 probe; `DmfZap.sol` has not changed | ledger: `VALID, BOUNDED` — **known**, nothing new | unchanged: refuse `venue == tokenIn` and a falling input balance, in the next zap | **no** for the live zap |
| DF-4 | low (confidence high) | *owner to set.* Suggested: **Low, future launches only** | `script/Deploy.s.sol:74-91`, `script/DeployUsdVault.s.sol:73-75`, `script/SeedFloor.s.sol:72-87` | **yes, by reading** — both deploy scripts stop after `new dmfGOLD(...)` / `new dmfUSD(...)`; `buy` is public from construction; `SeedFloor.run()` requires `totalSupply() == 0` unless `ALLOW_EXISTING=1` (`SeedFloor.s.sol:78`). Not executed | *open.* Suggested: `VALID, BOUNDED` — **known window, new angle** | no code change now: one runbook rule (below). The DF-1 constructor floor would close it for good | **no** |

### DF-1 and DF-2 — reported again, as expected

Nothing in either write-up is new. Both need a state the live contracts are not in, and the report
says so itself: finding 1 is *"blocked on a specifically established permanently seeded instance"*,
finding 2 is *"not reachable against the documented router-only, owner-renounced zap"*.

The scanner still takes that state from the repository, not from the chain. We read it again,
through `scripts/monitor-celo-dmf.py`, `forno.celo.org`, block 84,967,893, 2026-12-10, 28 checks,
0 alerts:

```
dmfGOLD 0xcD9E…aEf   supply 7,486        dead 1,000   accountedReserves 7,516 = token balance
dmfUSD  0x332d…7F0   supply 20,945,230   dead 1,000   accountedReserves 21,001,703 = token balance
DmfZap  0x4e91…Aa9e  owner 0x0000…0000 (renounced)
venueAllowed  Squid true · LI.FI true · XAUt0 false · dmfGOLD false · dmfUSD false · Mento false · 0x0 false
```

Identical to the 2026-12-08 read. Both will keep appearing in every scan of this source; that is
what "known, accepted limitation" looks like to a scanner, and the dossier already carries them as
R-13 and the DF-2 row.

One thing the first scan left open is still open here: the report says *"Exact economics vary with
fee cap and scale"* and again gives no dmfUSD-cap sequence. Our arithmetic replay for that cap is in
the PR #14 review (unseeded vault, `feeCap` 20,000,000: no profit below `400 × feeCap` of reserves,
+80,249,376 atoms on a 200,500,000-atom deposit at 40,000 USDT of attacker capital).

### DF-4 — the deploy-to-seed window, as a way to block a launch

**What it says.** A new vault is deployed in one transaction and seeded in a later one. In between,
`buy` is open to anyone. If a stranger buys first, supply is no longer zero, and the default
`SeedFloor` run stops with *"vault already has supply (set ALLOW_EXISTING=1)"*. The stranger has not
stolen anything; they have forced the team to stop and choose.

**Is it real?** Yes. Checked by reading the three scripts and `dmfGOLD.sol:161-164`. Nothing was
executed.

**Is it new?** The window is not. `BRIEF.md` §6.1 already says *"there is no executable enforcement
of seeding outside the deploy path (the deploy-to-seed window is a manual step)"*, question 2 in the
same brief asks the reviewer to rate it, and R-13 says the seed is a launch step and not a property
of the bytecode. What is new is the angle: until now the record treated the window as the place
where DF-1 could happen, not as a way to make the seed script refuse.

**Does it touch the live contracts?** No. Both vaults were seeded on 2026-11-24 and hold the
1,000 dead shares today. The window closes for good once the seed exists. This is about a future
deployment only.

**What it costs if it happens.** At that point the vault has no users, no zap and no app in front of
it (`docs/20-mainnet-launch.md` §4: seed first, then the zap, then the app). The clean answer is to
abandon the address and deploy again, which costs gas. The risky answer is `ALLOW_EXISTING=1`:
seeding on top of a first position someone else chose is the DF-1 setup with the team as the later
depositor. `SeedFloor`'s own check only requires that *something* reached the dead address
(`SeedFloor.s.sol:160`); the 1,000-share rule is enforced later, by `DeployGuards.requireSeeded`.

**Suggested handling (owner to decide).**

1. No contract or script change now. A factory or a constructor-funded seed is the proper fix, and it
   is the same next-generation change DF-1 already asks for.
2. One sentence in `docs/20-mainnet-launch.md` §4: *if `SeedFloor` refuses because the vault already
   has supply that is not ours, do not use `ALLOW_EXISTING=1` — abandon the address and redeploy.*
3. One line in the ledger and the dossier's DF table, pointing at R-13.

## Verdict

*Reviewing side's summary, for the owner to accept or replace.*

The retest did what it was run for. DF-3 is gone from the report and the fix is cited as a control.
DF-1 and DF-2 are reported again because the deployed source cannot change; neither is reachable on
the three live contracts as they stand on 2026-12-10, and nothing has to be redeployed.

The one new finding, DF-4, is Low, concerns only a future launch, and names a gap the brief already
discloses. It needs a runbook sentence, not code.

A third scan of the same source would return DF-1 and DF-2 again. It is worth running only after a
change to `contracts/src` or `contracts/script`.

## Still open after this triage

| What | Status |
|---|---|
| Owner's position and severity on DF-4; ledger and dossier line | **OPEN** |
| Runbook sentence for a refused seed (`docs/20-mainnet-launch.md` §4) | **NOT DONE** |
| The dmfUSD fee-cap test measures a run where the attacker loses (PR #14 review, note 2) | **OPEN** — a test and wording point; no effect on the live contracts |
| A signed report, or a PDF, from DayBreak | **NOT RECEIVED** — second time |
| From the first triage: DF-1 Foundry test, DF-1 correction notes, DF-3 fix, ledger lines | **DONE** in PR #14 (`bb03160`) |
