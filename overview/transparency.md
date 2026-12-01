---
title: Transparency
description: What the reserve holds, what the token liabilities are, and where to check both on Base and Celo.
audience: both
section: overview
order: 6
date: 2026-12-01
---

# Transparency

_Moved from dmfam.org/transparency on 2026-12-01, so the technical detail lives with the other reference material instead of on the marketing site._

## What this page is

This page names where the reserve and supply figures live, so you can read them from the chain yourself rather than through a third party.

The figures are contract state. They cannot disagree with the contract, and no one has to be trusted to report them.

All data is verifiable directly on-chain. This UI is just a convenience layer on top of contract state.

## Reserve and liabilities

Reserves are held in USDC and tracked in contract state.

Deterministic mint/burn accounting with transparent totals.

Backing per token is the reserve divided by the token supply. Both sides of that division are public. On Base the reserve is the USDC balance of the token contract and the supply is totalSupply(); on Celo the vault prices from the reserve it has accounted through buys and refunds, exposed as totalAssets(), which is the figure to compare with totalSupply().

## Where to look on Base

- dmfUSD token contract — 0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7
- USDC on Base (the reserve asset) — 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

On basescan.org, open the dmfUSD contract and read two things: the USDC balance held at that address (Read as Proxy → balanceOf, with the token address as the argument) and totalSupply(). Divide the first by the second and you have the backing per token, computed by the chain rather than by us.

The contract also exposes getBackingPerToken(), which returns the same ratio already scaled for display, so you do not have to do the division by hand.

## Celo

Celo mainnet is chain ID 42220. Two vaults run there, each holding one reserve, and neither is the Base dmfUSD contract.

| What | Address |
|---|---|
| dmfGOLD vault | 0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf |
| dmfUSD vault | 0x332df3474c68353cbE1eCa57D5418B34cbBC17F0 |
| XAUt0, the gold reserve | 0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff |
| USDT, the dollar reserve | 0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e |

- Read totalSupply() on the vault: the shares in existence. Shares use 6 decimals.
- Read balanceOf(vault) on the reserve token: the reserve sitting in the vault. Reserves use 6 decimals here, so both figures are comparable without rescaling.
- Read totalAssets() on the vault: the reserve it has accounted through buys and refunds. This is the number the vault prices from, and it should be at least totalSupply().

balanceOf on the reserve can sit above totalAssets(), because a token sent straight to the vault is not credited to the accounted reserve. That is why the comparison is totalAssets() against totalSupply(), with balanceOf as a floor rather than the price input.

Two explorers index Celo and either is enough: celoscan.io and celo.blockscout.com. If an address page looks empty, the explorer is usually on the wrong chain — BaseScan is a different chain.
