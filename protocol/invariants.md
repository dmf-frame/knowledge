---
title: Protocol Invariants
description: The properties the contracts must always satisfy on each deployment, and the Foundry and Certora verification behind each.
audience: both
section: protocol
order: 4
---

# Protocol Invariants

The DMF protocol is built on a set of mathematical invariants that must hold true under all conditions. They are
checked by two independent systems: the 8 Foundry stateful invariant tests (100,000 runs each at depth 128 under
the `security` test profile) and 10 Certora Prover checks. The list below is the property set those tools cover
**for the Base contract**.

The Celo deployment has its own property set, its own tool runs and one structural difference that changes
invariant 2 below: see [Celo vault invariants](celo-invariants.md) and [The Celo contracts](#the-celo-deployment).

## 1. Supply ≤ Reserves (Solvency)

The total supply of dmfUSD must never exceed the USDC balance held by the contract. Because fees are deducted before minting and retained as excess backing, the backing ratio is always >= 100%. The invariant `USDC.balanceOf(this) >= totalSupply` is the core solvency guarantee.

## 2. Reserves Not Overstated (N/A — Live Balance)

Since the contract uses `USDC.balanceOf(this)` directly (no internal `usdcReserves` counter), there is no separate accounting variable that could be overstated. The live balance IS the reserve. This design eliminates the griefing vector where direct transfers could inflate a tracked reserve counter differently from the actual balance.

## 3. No Admin Drain Path

There is no function that allows an admin to withdraw USDC from the contract. The only way USDC leaves the contract is through user-initiated `refund()` or `refundTo()` calls. Dev fees are paid in dmfUSD, not USDC — verified as a structural invariant.

## 4. Fee Is Bounded

The total fee per transaction must never exceed `MAX_VARIABLE_FEE_USDC` ($20). This is enforced at the contract level and verified by fuzz + invariant testing.

## 5. Fee Split Integrity

The Operations fee + backing fee must always equal the total fee. With the current parameters: Operations fee = 10 bps, backing fee = 15 bps, total = 25 bps. This holds across all amounts including at the cap boundary.

## 6. Buy Increases Total Supply

When `buy()` is called, `totalSupply` increases by exactly two mints: the buyer's shares for `usdcAmount - fee`, and the operations commission minted from the 0.10% share — both priced at the pre-deposit backing-per-token. No other supply is ever created.

## 7. Refund: Net Supply Falls by Burn Minus Operations Mint

When `refund()` is called, `totalSupply` decreases by the burned `tokenAmount` and increases again by the operations commission minted in the same call — 10 bps of the gross USDC value (capped, split between the two fee recipients). The net change is `devCommissionDmfUsd - tokenAmount`, not the burn amount alone. The two legs are tracked separately: `totalBurned` counts the refund burn, `totalMinted` counts both the buy mints and this operations mint, and the Certora `supply_tracking` invariant asserts `totalSupply() == totalMinted() - totalBurned()`.

## 8. Buy-Refund Symmetry

A buy-then-refund cycle returns the user's principal minus fees and leaves the contract with a higher USDC-per-token ratio than before the cycle: the 0.15% backing share is never returned to anyone.

## 9. No Privileged or Route-Only Entrypoints

The deployed contract has no privileged routing entrypoints and no router role — no address is trusted to move funds, and nothing pre-funds backing on a caller's behalf. The state-changing surface is exactly `buy()`, `refund()` and `refundTo()` (callable by anyone, `nonReentrant`), plus the owner-only `setDevFeeRecipients()`, which only sets the two fee-recipient addresses and their split and cannot move USDC; the sole other owner-gated function is Ownable2Step's `transferOwnership()`, which moves ownership, not funds. `buy()` pulls USDC straight from `msg.sender` via `safeTransferFrom`.

## 10. Read-Only Quote Surface Consistency

The contract exposes an ERC-4626-style **read-only** quote surface — `asset()`, `totalAssets()`, `convertToShares`/`convertToAssets`, `preview*`, `max*` — and no `deposit()`, `mint()`, `withdraw()` or `redeem()`. Those quote functions must stay consistent with the real `buy()` and `refund()` math, and `totalAssets()` must equal `USDC.balanceOf(this)` exactly.

## 11. Reentrancy Protection

`buy()` and `refund()` are protected by OpenZeppelin's `ReentrancyGuard`. Multiple sequential operations are safe and cannot be re-entered.

## 12. Backing Never Negative

The backing fee component must always be >= 0. With the current fee structure, backing is always positive (15 of 25 bps).

## The Celo deployment

Celo carries two vaults and DmfZap, and its verification ran separately:

- **Certora:** 15 rules, all verified with no violation found. Fourteen complete in seconds; the rule that the
  share price never falls on a refund needs a 7200 s solver budget and completes in 1838 s — a slowness, not a
  failure. The rules were shown to bite: deleting one guard makes its own rule fail.
- **Foundry:** 170 passed, 0 failed, 2 skipped (172 total).
- **Live fork:** 10 tests against the deployed bytecode and real chain state.
- **Replay:** every transaction that ever touched the product — 22 blocks, 86 calls — re-executed against the
  state before its block; the resulting state matched the chain.
- **DmfZap:** three contract rules verified (owner-only curation, no dangerous target, unlisted venue reverts)
  plus a links-soundness check. The zap's three value-flow properties are **not** formally proven; they rest on
  behavioural tests, the live-fork suite and the replay.

Where the Celo invariants differ from the list above:

- **Invariant 2 does not apply as written.** The Celo vaults track `accountedReserves`, and `totalAssets()`
  returns it. A reserve token sent straight to the vault stays in the token balance without entering the price, so
  `RESERVE.balanceOf` may exceed `totalAssets()`. The property is that accounting cannot be overstated relative to
  what the vault actually received through buys — not that a live balance equals a counter.
- **The commission is shares, not tokens.** Where Base mints dmfUSD to its fee recipients, Celo mints vault shares
  to `devFeeRecipient` at the pre-call price. Supply still rises by exactly the commission, at the pre-call price.
- **The cap is per vault:** 5,000 raw XAUt0 (0.005 XAUt0) for dmfGOLD and 20,000,000 raw USDT (20 USDT) for the
  Celo dmfUSD. The owner cannot change either.
