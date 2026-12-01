---
title: What DMF is, and what it is not
description: DMF is a reserve vault and an interface to that vault. It does not lend, borrow, or pool liquidity — and this page states each of those as a fact about deployed code, not as a regulatory conclusion.
tags: [overview, positioning, vault]
updated: 2026-12-01
---

# What DMF is, and what it is not

This page exists because "DeFi" and "reserve vault" get used interchangeably, and they are not the same
thing. Everything below describes what the deployed contracts do. Each claim is checkable against
`protocol/addresses.md`, `protocol/fee-mechanism.md`, and the ABIs in `reference/contract-abis/`.

## What DMF is

DMF is a reserve vault and a wallet interface for that vault. Each vault holds one named reserve:

| Deployment | Vault | Reserve |
|---|---|---|
| Celo | dmfGOLD | XAUt0 (Tether Gold) |
| Celo | dmfUSD | USDT (Tether USD) |
| Base | dmfUSD | USDC |

A buy deposits that reserve and mints tokens. A sell burns tokens and sends the reserve back, minus the
vault fee. Backing per token is the reserve the vault counts, divided by the number of tokens issued.

You keep the wallet. The interface holds no keys, and the reserve is not lent, invested, or leveraged.

## Is DMF a DeFi product?

No. DMF does not lend, borrow, or pool liquidity, and it is not a stack of protocols put to work for a
return. It is a reserve vault plus an interface: a buy deposits the reserve and mints a claim on it, a sell
burns that claim and returns the reserve minus the vault fee. There is no borrow function, no collateral
market, and no DMF liquidity pool, so the ordinary meaning of DeFi does not describe it.

## Why that is not DeFi

Used in the ordinary sense, DeFi means lending, borrowing, pooled liquidity, or a stack of protocols put
to work for a return. DMF does something narrower: it holds a reserve and issues a claim on it.

- There is no borrow function.
- There is no collateral market.
- There is no DMF liquidity pool.
- The reserve stays in the contract until a holder sells.
- Nothing in the fee is interest, and nothing is routed into another protocol to earn a return.

The fee is the vault's own charge: 0.25% per buy or sell, capped per deployment — 20 USDC on Base, 20
USDT for Celo dmfUSD, 0.005 XAUt0 for Celo dmfGOLD. Of that fee, 60% (0.15%) stays in the vault as
additional backing and **mints no tokens** for that portion; the remaining 40% (0.10%) is the Operations
portion, paid according to the contract's fee-recipient logic. See `protocol/fee-mechanism.md`.

## The swap venue on Celo, disclosed

A gold purchase on Celo can be made in one transaction through `DmfZap`
(`0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e`), a DMF convenience contract wired to the dmfGOLD vault.

The zap swaps the caller's token through an external venue and then mints shares into the vault. Three
things are worth stating plainly:

- The venue is not operated by DMF, and DMF runs no pool for it.
- Which venues the zap may route through is curated on-chain via `setVenue(venue, allowed)`; a target that
  is not curated reverts with `VenueNotAllowed`, and the reserve, the zap, the vault and the zero address
  cannot be curated at all.
- The zap keeps nothing. Shares go to the caller, and the call reverts unless it delivers the caller's
  stated `minShares`.

A bridge or swap on another website is likewise not DMF. Using one of those tools to obtain the reserve
asset does not turn the vault into a lending market or a multi-protocol platform.

## What this page does not say

This page does not conclude anything about financial-regulation categories. Whether a product is a "service
provider", an exchange, or something else in a legal sense is a question for counsel, not for a
documentation page. The wording here describes what the contracts do and what they deliberately do not do.
