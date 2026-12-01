---
title: For Developers
description: "Integration reference for both deployments: addresses, ABI surface, events, and buy and refund flows on Base and on Celo."
audience: both
section: guides
order: 2
---

# For Developers

This guide covers the Base contract. Celo is a separate deployment with three contracts of its own — see
[For Developers on Celo](for-developers-celo.md) before you integrate there, because two of the reads differ.

dmfUSD on Base is an ERC-20 with an ERC-4626-style **read-only** quote surface (`asset`, `totalAssets`,
`convertTo*`, `preview*`, `max*`). Public integrations should use the direct `buy()` and `refund()` flows;
`previewFees(principal)` returns the dev and backing fee split for any amount.

## Core Facts

| | Base | Celo (gold vault) | Celo (dollar vault) |
|---|---|---|---|
| Chain ID | 8453 | 42220 | 42220 |
| Contracts | one dmfUSD contract | dmfGOLD + DmfZap | dmfUSD + DmfZap |
| Reserve | USDC | XAUt0 | USDT |
| Decimals | 6 | 6 | 6 |
| Backing read | `balanceOf` is the reserve | `totalAssets()` | `totalAssets()` |
| Fee | 0.25%, capped at 20 USDC | 0.25%, capped at 0.005 XAUt0 | 0.25%, capped at 20 USDT |

In every case: no oracle, no debt, no liquidation, no upgrade path. The Celo commission is minted as vault shares
rather than as tokens, and on Celo `balanceOf` is **not** the backing read — `totalAssets()` is.

## Buy dmfUSD

```solidity
IERC20(USDC).approve(dmfUSDAddress, usdcAmount);
IDmfUSD(dmfUSDAddress).buy(usdcAmount);
```

## Refund dmfUSD

```solidity
IDmfUSD(dmfUSDAddress).refund(dmfAmount);
IDmfUSD(dmfUSDAddress).refundTo(receiverAddress, dmfAmount);
```

No extra approval is needed for refunds because the dmfUSD is burned from the caller balance.

## Events to Watch For

```solidity
event Buy(address indexed buyer, uint256 usdcIn, uint256 userTokensMinted, uint256 devCommissionDmfUsd, uint256 backingFeeUsdc);
event Refund(address indexed sender, address indexed recipient, uint256 tokensBurned, uint256 usdcOut, uint256 devCommissionDmfUsd, uint256 backingFeeUsdc);
```

## Common Errors

| Error | What Went Wrong |
|---|---|
| `InvalidAddress()` | Zero address supplied |
| `InvalidAmount()` | Zero amount supplied |
| `OnlyOwner()` | Non-owner tried an owner-only setup function |
| Revert on approve | Not enough USDC approved |
| Revert on buy | Amount too small after fee or insufficient USDC |
| Revert on refund | Insufficient dmfUSD balance or insufficient live reserves |

## Quick Reference

```text
Base mainnet (chain ID 8453)
dmfUSD   0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7
USDC     0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

Celo mainnet (chain ID 42220)
dmfGOLD  0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf   reserve XAUt0 0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff
dmfUSD   0x332df3474c68353cbE1eCa57D5418B34cbBC17F0   reserve USDT  0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e
DmfZap   0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e

decimals(): 6 on every contract and both reserves, on both chains
```

ABIs from the build artifacts: [Celo dmfGOLD](../reference/contract-abis/celo-dmfgold.json) ·
[Celo dmfUSD](../reference/contract-abis/celo-dmfusd.json) · [Celo DmfZap](../reference/contract-abis/celo-dmfzap.json).
The Base dmfUSD ABI is on BaseScan, where the source is verified — copy it from the **Contract → Read/Write** tabs.
