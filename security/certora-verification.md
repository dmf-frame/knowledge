---
title: Certora Formal Verification
description: "The Certora Prover checks run against both deployments — the 10 Base dmfUSD rules, and the 15 rules on the Celo vaults and DmfZap."
audience: both
section: security
order: 3
---

# Certora Formal Verification

Both deployments were formally verified with the Certora Prover. The Base dmfUSD contract carries 10 checks; the Celo vaults and DmfZap carry 15 rules. The two runs are separate and the rule names differ.

## Full Spec (10 Checks Verified)

The complete Certora verification proved 10 checks across two spec files covering all core contract behaviors:

### Math spec (`dmfUSD.math.spec`)

| Rule | Status | What It Proves |
|------|--------|----------------|
| `fee_formula_matches_implementation` | ✅ | The fee formula in the spec matches the contract implementation |

### System spec (`dmfUSD.system.spec`)

| Rule / Invariant | Type | Status | What It Proves |
|------|------|--------|----------------|
| `supply_tracking` | Invariant | ✅ | Total supply tracks buys/refunds correctly |
| `reserve_covers_supply` | Invariant | ✅ | USDC reserves always cover total supply (solvency) |
| `token_never_approves_usdc_spender` | Invariant | ✅ | Contract never approves USDC spending to itself |
| `valid_developer_configuration` | Invariant | ✅ | Dev fee configuration stays valid |
| `configured_asset_is_six_decimal_usdc` | Rule | ✅ | The configured asset is 6-decimal USDC |
| `backing_getter_respects_exact_reserve_invariant` | Rule | ✅ | Backing getter matches the exact reserve invariant |
| `public_solvency_view_is_covered` | Rule | ✅ | Public solvency view is sound |
| `buy_pulls_exact_usdc_and_does_not_dilute` | Rule | ✅ | buy() pulls exact USDC without diluting existing holders |
| `refund_cannot_overdraw_or_dilute` | Rule | ✅ | refund() cannot overdraw reserves or dilute holders |

## The Celo run (15 rules, all verified)

The Celo deployment verified 15 rules across the two vaults and DmfZap, with no violation found. Fourteen complete
in seconds.

One needs a larger solver budget: **`price_never_falls_on_refund`** is given 7200 s and completes in 1838 s. That
is a slow rule, not a failing one — it reasons about the share price across the whole redeem path, and the prover
needs room to finish.

DmfZap carries three contract rules:

- owner-only curation (`setVenue`)
- no dangerous target can be curated (the reserve, the zap, the vault and the zero address are rejected)
- an unlisted venue reverts (`VenueNotAllowed`)

plus a **links-soundness** check, which shows those rules reason about the right instances rather than vacuously.

The rules were shown to bite: deleting a single guard makes its own rule fail, so a green result is not vacuous.

**What is not proven on Celo.** DmfZap's three value-flow properties — that the swap output reaches the vault, that
the minimum is enforced end to end, and that unused input returns — are not formally proven. They rest on
behavioural tests, the live-fork suite and the transaction replay. Rule names and the full property list are in
[Celo vault invariants](../protocol/celo-invariants.md).

## Structural Approach

The verification used CVL (Certora Verification Language) to model the contract's state transitions. The prover exhaustively checks all possible execution paths against the specified rules, including:

- All possible caller addresses (owner, holder, and arbitrary third-party caller — the contract has no route-caller role)
- All possible input amounts (zero, small, large, cap-boundary)
- All possible state combinations (initial, post-buy, post-refund, post-transfer)
- Reentrancy scenarios via callbacks

## Prover Runs

```bash
cd ~/DMF_web_v2                      # repo root — both conf files use repo-relative paths
certoraRun certora/conf/dmfUSD-system.conf    # 9 checks (system spec, linked-USDC model)
certoraRun certora/conf/dmfUSD-math.conf      # 1 check (exact fee arithmetic)
```

Reports are published from Certora Prover runs against the math and system specs. Job identifiers change between runs; use the URLs recorded in `DMF_web_v2/public/security-report.md` (2026-08-05 math + system jobs) as the current public record.

## Known Limitations

Two properties were excluded from the lean spec due to Certora limitations:
- `backing_minimum` — depends on `USDC.balanceOf()`, which is Havoc'd by low-level `.call()` in SafeERC20
- `owner_preserved` — `renounceOwnership()` by-design sets owner to zero

These are covered by Foundry invariant tests instead.
