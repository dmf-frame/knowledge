---
title: Celo Contracts
description: Celo mainnet vaults and DmfZap, the 0.25% fee and its cap, owner powers, and the measured verification.
audience: both
section: protocol
order: 5
---

# Celo Contracts

Three contracts are live on Celo mainnet (chain ID 42220). They are separate from the Base dmfUSD contract. Network settings are in [Celo network configuration](../reference/celo-network-config.md). Properties a reader can check are in [Celo vault invariants](celo-invariants.md).

| Name | Address | Role | Reserve token |
|------|---------|------|---------------|
| dmfGOLD | `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` | Vault for gold. Shares are the dmfGOLD balance. | XAUt0 `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` |
| dmfUSD | `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` | Vault for dollars. Shares are the Celo dmfUSD balance. | USDT `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` |
| DmfZap | `0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e` | Convenience contract. One transaction buys shares. | XAUt0, the reserve of the vault it is wired to |

The Celo dmfUSD address is not the Base dmfUSD address. dmfGOLD's XAUt0 does not back dmfUSD. dmfUSD's USDT does not back dmfGOLD.

## What each contract does

A vault takes the reserve token and mints shares, and it burns shares and returns the reserve token. The calls are `buy(uint256 reserveAmount)` and `buyWithMinShares(uint256 reserveAmount, uint256 minShares)`. Redeeming is `refund(uint256 tokenAmount)` or `refundTo(address recipient, uint256 tokenAmount)`. There is no `deposit`, `mint`, `withdraw`, or `redeem` state-changing function.

`burn(uint256 amount)` destroys the caller's own shares and returns no reserve. It is not the redeem path.

The share price is the ratio of the vault's accounted reserve to its supply, read before the call changes either number. `totalAssets()` returns that accounted reserve. `getBackingPerToken()` returns it per share at 6-decimal precision (`accountedReserves * 1e6 / totalSupply`, or `1e6` when supply is zero). The price is not a market feed. There is no oracle.

`accountedReserves` moves when reserve enters through a buy and when reserve leaves through a refund. A reserve token sent straight to the vault stays in the token balance and is not added to the price. `RESERVE.balanceOf` can therefore sit above `totalAssets()`. The payout still checks the token balance before reserve leaves.

The vault holds the reserve token for every share it has issued. There is no debt, no lending, no yield strategy, and no third party holding the reserves.

DmfZap exists so a buy is one transaction. The call is:

```solidity
zapAndMint(tokenIn, amountIn, minReserveOut, venue, swapData, minShares)
```

The caller states `minShares`. The zap reverts if it cannot deliver that minimum. Shares go to the caller. The zap keeps nothing. On the deployment read for this page, `VAULT()` is the dmfGOLD vault and `RESERVE()` is XAUt0. Read those two views before integrating. The zap's value flow is covered by tests, not by formal proof. See the verification block below.

ABIs, as extracted from the build artifacts:

- [celo-dmfgold.json](../reference/contract-abis/celo-dmfgold.json)
- [celo-dmfusd.json](../reference/contract-abis/celo-dmfusd.json)
- [celo-dmfzap.json](../reference/contract-abis/celo-dmfzap.json)

## Fees

The fee is 0.25% (25 bps) of principal on buy and 0.25% on refund, calculated in the reserve token, then capped.

| Vault | Cap in reserve units | Cap in tokens |
|-------|----------------------|---------------|
| dmfGOLD | 5,000 | 0.005 XAUt0 |
| dmfUSD | 20,000,000 | 20 USDT |

Above the size where the cap binds, the fee stops growing. For gold that size is 2 XAUt0 (0.25% of 2 is 0.005). For dollars it is 8,000 USDT (0.25% of 8,000 is 20). Those two thresholds are arithmetic on the rate and the cap, not a record of a trade.

The fee splits. Of the capped fee, 10/25 is the operations commission and 15/25 stays in the vault as reserve. The commission is minted as shares to `devFeeRecipient`, at the pre-call price. No reserve token is paid to that address. Reserve leaves the vault only on a user's refund. `previewFees(uint256 principal)` returns `(devFee, backingFee)` in reserve units.

<!-- TODO(verify): the task fact sheet says the fee is taken in the reserve token and does not describe a split. The vault source and previewFees split the capped fee 10/25 minted as shares and 15/25 retained as reserve. Reserve is not sent to the recipient. -->

Below a principal of 400 atoms the fee rounds down to zero. The arithmetic is in [Celo fees](../education/celo-understanding-fees.md). The owner cannot change the rate or the cap.

## Owner powers

There is no fee-changing power, no upgrade power, no pause power, and no admin mint. The owner cannot create shares out of nothing, cannot freeze a balance, and cannot stop redemptions.

What the deployed ABI actually exposes:

| Contract | Function | What it does |
|----------|----------|--------------|
| DmfZap | `setVenue(address venue, bool allowed)` | Curates the addresses the zap may route through. The zap reverts with `VenueNotAllowed` on a target that is not curated. The reserve, the zap, the vault, and the zero address cannot be curated (`InvalidVenue`). |
| dmfGOLD, dmfUSD | `transferOwnership(address)` then `acceptOwnership()` | Ownable2Step. A new owner must accept. |
| DmfZap | `transferOwnership(address)` | Sets the zap owner in the same call. The zap ABI has no `acceptOwnership`. |
| DmfZap | `renounceOwnership()` | Sets the zap owner to the zero address. One way. |
| dmfGOLD, dmfUSD | `setDevFeeRecipient(address)` | Changes who receives the commission shares. It does not change the fee rate or the cap, and it cannot withdraw the reserve. |
| dmfGOLD, dmfUSD | `renounceOwnership()` | Present from Ownable2Step. |

<!-- TODO(verify): the task fact sheet calls the complete owner list "venue curation" and "two-step ownership transfer", and says nothing else. The vault ABI also has setDevFeeRecipient. The zap ABI transfers ownership in one call and has no acceptOwnership. -->

The formal rules on the zap cover owner-only curation, the refusal of a dangerous target, and the revert on an unlisted venue. They are in [Celo vault invariants](celo-invariants.md).

Deployment sender recorded for all three contracts: `0x7C5F7c1735abc99e999684d97b9e0d77b662efe8`.

Owner read from all three contracts on 2026-11-27: `0x775B9ddcDB777b6A79aD0B2FdeEd7f33a2ae4568`.

<!-- TODO(verify): the task fact sheet labels 0x7C5F7c1735abc99e999684d97b9e0d77b662efe8 as owner and deployer. The review evidence and a 2026-11-27 owner() read on all three contracts return 0x775B9ddcDB777b6A79aD0B2FdeEd7f33a2ae4568. The 0x7C5F address matches the deployment sender in the review cover. -->

## What is absent

- No oracle. The share price is the vault's own ratio.
- No admin mint.
- No pause function.
- No liquidation.
- No upgrade. The deployed bytecode cannot be replaced. A fix is a new contract. The old one keeps running as deployed.

## Verification status

Self-verified to this standard; independent review in progress.

- The deployed bytecode of all three contracts was compared with a rebuild of the repository source. The bytes matched. Constructor immutables were masked on both sides, and metadata was compared.
- Certora formal verification on the deployed source: 15 rules, all verified (no violation found). Fourteen of them complete in seconds. The rule that the share price never falls on a redeem needs a larger solver budget (7200 s) and completes in 1838 s. That is a slowness, not a failure.
- The rules were shown to bite. Deleting one guard makes its own rule fail, so a green result is not vacuous.
- DmfZap: three contract rules verified (owner-only curation, no dangerous target, unlisted venue reverts) plus a links-soundness check. The links-soundness check shows those rules reason about the right instances. The zap's three value-flow properties are not formally proven. They are covered by behavioural tests, the live-fork suite, and the replay below.
- Foundry test suite: 170 passed, 0 failed, 2 skipped (172 total).
- Live-fork suite: 10 tests against the deployed bytecode and real chain state.
- Transaction replay: every transaction that ever touched the product, 22 blocks and 86 calls, was re-executed against the state before its block. The resulting state matched what the chain holds.

No figure in that list is an estimate. The rule names and which of them are proofs are on [Celo vault invariants](celo-invariants.md).
