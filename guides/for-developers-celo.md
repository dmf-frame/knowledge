---
title: For Developers on Celo
description: Chain, addresses, 6-decimal reserves, buy and refund calls, and the zap floor for the Celo vaults.
audience: both
section: guides
order: 5
---

# For Developers on Celo

This page is the Celo deployment. The Base dmfUSD integration is [For developers](for-developers.md). The two do not share addresses or reserves. A balance does not move between them inside either app.

Full mechanism, owner surface, and verification figures: [Celo contracts](../protocol/celo-contracts.md). Properties and which ones are proofs: [Celo vault invariants](../protocol/celo-invariants.md). Chain settings: [Celo network configuration](../reference/celo-network-config.md).

## Chain and addresses

| | |
|---|---|
| Chain ID | 42220 |
| RPC | `https://forno.celo.org` |
| Explorers | `https://celoscan.io`, `https://celo.blockscout.com` |
| dmfGOLD | `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` |
| dmfUSD (Celo) | `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` |
| DmfZap | `0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e` |
| XAUt0 | `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` |
| USDT | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` |

XAUt0 backs dmfGOLD. USDT backs the Celo dmfUSD. On 2026-11-27 both reserve tokens returned `decimals() = 6` on the public RPC, and both share tokens returned 6. The vault constructor reverts with `InvalidTokenDecimals` if the reserve does not report 6.

<!-- TODO(verify): the task fact sheet says XAUt0 has 8 decimals. The live token at the address above reports 6, which is also what the constructor requires. The gold fee cap of 0.005 XAUt0 is 5,000 raw units at 6 decimals. Live feeCap() on dmfGOLD is 5000. Live feeCap() on the Celo dmfUSD is 20000000, which is 20 USDT at 6 decimals. -->

## ABIs in this repository

The files are the `abi` arrays from the build artifacts of the deployed contracts. They are not hand-written.

- [reference/contract-abis/celo-dmfgold.json](../reference/contract-abis/celo-dmfgold.json)
- [reference/contract-abis/celo-dmfusd.json](../reference/contract-abis/celo-dmfusd.json)
- [reference/contract-abis/celo-dmfzap.json](../reference/contract-abis/celo-dmfzap.json)

The two vault ABIs have the same function names. dmfUSD on Celo is the same vault shape with a different reserve.

## Buy and redeem

Approve the reserve token for the vault, then call the vault. `buy` takes the reserve amount. `buyWithMinShares` takes the same amount plus a floor on shares.

```solidity
IERC20(reserve).approve(vault, reserveAmount);
vault.buy(reserveAmount);
```

Redeeming is `refund` or `refundTo`. The vault burns the caller's shares and sends reserve to the caller, or to `recipient`.

```solidity
vault.refund(shareAmount);
vault.refundTo(recipient, shareAmount);
```

`burn(amount)` destroys the caller's shares and returns no reserve. Do not call it when you mean to redeem.

The fee is 0.25% of principal on buy and on refund, capped at 0.005 XAUt0 or 20 USDT. `previewFees(uint256 principal)` returns `(devFee, backingFee)` in reserve units. The operations part is minted as shares. The backing part stays in the vault. Detail is on [Celo contracts](../protocol/celo-contracts.md).

## Zap

DmfZap is one transaction instead of a separate approve-then-buy sequence against the vault. The caller still has to approve the zap for `tokenIn` when that token requires an allowance. The call:

```solidity
zap.zapAndMint(tokenIn, amountIn, minReserveOut, venue, swapData, minShares);
```

`minShares` is the caller's floor. The zap reverts if it cannot deliver that minimum. Shares go to the caller. The zap keeps nothing.

On 2026-11-27, `VAULT()` was the dmfGOLD vault and `RESERVE()` was XAUt0. Read both views. Do not point a Celo dmfUSD integration at this zap without that read.

The zap's value flow (it keeps nothing, it forwards every share, it honours the floors) is covered by behavioural tests, the live-fork suite, and the transaction replay. It is not formally proven. The three proven zap rules are owner-only curation, no dangerous target, and the revert on an unlisted venue, plus a links-soundness check. See [Celo vault invariants](../protocol/celo-invariants.md).

## What will bite

- Decimals. Both reserves report 6. Both share tokens use 6. Never assume 18. Never scale this XAUt0 address as 8 decimals. `getBackingPerToken()` is a 6-decimal fixed-point ratio of `accountedReserves` to `totalSupply`.
- Price source. The vault prices off `accountedReserves` (`totalAssets()`), not off `RESERVE.balanceOf`. A direct transfer does not move the price.
- Non-upgradeable. The deployed bytecode cannot be replaced. A new address is a new integration. The old contract keeps running as deployed.
- `burn` is not `refund`. One returns reserve. The other does not.
- The zap is wired to one vault. Read `VAULT()` and `RESERVE()`.
- This dmfUSD is not Base dmfUSD (`0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7` on chain ID 8453).

Errors an integrator actually meets, taken from the ABI: `InvalidAmount`, `InvalidAddress`, `InsufficientReserves`, `InsufficientShares`, `BurnLeavesTooFewShares`, `InvalidTokenDecimals` on the vault; `VenueNotAllowed`, `InvalidVenue`, `InsufficientOutput`, `InsufficientShares`, `InputShortfall`, `SwapFailed`, `NotOwner` on the zap.
