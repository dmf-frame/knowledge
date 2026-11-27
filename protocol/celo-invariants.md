---
title: Celo Vault Invariants
description: Backing, redeem, price, and zap properties of the Celo vaults, marked as formal proof or test-covered.
audience: both
section: protocol
order: 6
---

# Celo Vault Invariants

These are properties a reader can check on the Celo vaults. The contract surface they refer to is [Celo contracts](celo-contracts.md).

Certora on the deployed vault source: 15 rules, all verified, no violation found. Fourteen complete in seconds. `price_never_falls_on_refund` needs a solver budget of 7200 s and completes in 1838 s. That is a slowness, not a failure. Deleting one guard makes its own rule fail, so a green result is not vacuous.

Foundry: 170 passed, 0 failed, 2 skipped (172 total). Live-fork: 10 tests against the deployed bytecode and real chain state. Replay: 22 blocks, 86 calls, each re-executed against the state before its block, and the resulting state matched the chain.

Status line: self-verified to this standard; independent review in progress.

## 1. Shares are backed by the reserve the vault holds

Every share is a claim on reserve the vault holds. The figure the vault prices from is `accountedReserves`, exposed as `totalAssets()`, not a raw `balanceOf` that includes stray transfers. Reserve enters that figure through `buy` and leaves it through `refund` / `refundTo`.

Formally proven on the deployed source: `solvency_on_buy`, `solvency_on_refund`, `solvency_on_refundTo`, `solvency_on_refundTo_withCoveredBalance`, `buy_deposits_exactly`, `bootstrap_supplyCoversReserves`, `aDonationIsNotCredited`.

The Foundry invariant `invariant_backingCoversSupply` asserts `totalAssets >= totalSupply`. `invariant_holdsOnlyReserve` asserts the token balance is the accounted reserve plus any uncredited direct transfer. Both share tokens and both reserve tokens use 6 decimal raw units, so those integers are comparable without an 8-decimal rescale.

## 2. A redeem cannot pay out more than the reserves

`refund` and `refundTo` value the shares at the pre-call ratio, take the fee, and pay the remainder in the reserve token. The payout is refused unless the accounted reserve covers it and the token balance covers it.

Formally proven: `refund_pays_at_most_gross`, together with the solvency rules above.

## 3. The share price never falls on a redeem

A refund does not reduce reserve-per-share. The fee's backing portion stays in the vault, and the operations portion is minted as shares against reserve that stays put, so the ratio does not drop on the way out.

Formally proven: `price_never_falls_on_refund`. This is the rule that needs the 7200 s budget and completes in 1838 s. `price_never_falls_on_buy` is a separate rule and also verified. The 1838 s run is a slowness, not a failure.

## 4. A round trip cannot profit

Buying and then refunding does not leave the caller with more reserve than they put in. The formal rule is `round_trip_never_profits`, verified on the deployed source.

The fee rounds down to zero below a principal of 400 atoms. That edge is integer arithmetic on the 25 bps fee. It is documented in [Celo fees](../education/celo-understanding-fees.md). It is not a property to use.

## 5. The owner cannot mint, pause, or freeze

The deployed vault ABI has no pause, no freeze, and no function that mints shares without a deposit. `buy` and `buyWithMinShares` mint against reserve the vault receives. `setDevFeeRecipient` changes who receives commission shares. It does not mint by itself, and it cannot move the reserve. The owner cannot change the 25 bps rate or the fee cap.

This item is the shape of the deployed ABI, plus the trust boundary those functions implement. It is not one of the 15 named pricing rules. The absence of a pause or an admin mint is the absence of the function.

## 6. The zap cannot reach a target outside the curated list

`setVenue` is owner-only. A venue that is the reserve, the zap, the vault, or the zero address is rejected. A call that routes through an address that is not curated reverts.

Formally proven, as three contract rules plus a links-soundness check: owner-only curation (`setVenue_onlyOwner`), no dangerous target (`setVenue_cannotAllowADangerousTarget`), and an unlisted venue reverts. The links-soundness check shows those rules reason about the right instances.

The zap's three value-flow properties are not formally proven. Their names in the spec are `keepsNothing`, `forwardsEveryShare`, and `meetsTheCallersFloors`. The prover does not execute the vault at the zap's call site, so a green run of the three rules above is not a proof of the value flow. Those three properties are covered by behavioural tests, the 10 live-fork tests, and the replay of 22 blocks and 86 calls.

What the tests are covering, in one line each: the zap keeps nothing, every share goes to the caller, and a call that cannot meet the caller's `minShares` floor reverts.
