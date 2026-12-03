---
title: What DMF is, and what it is not
description: DMF is a reserve vault and an interface to that vault. It does not lend, borrow, or pool liquidity. Each statement here can be checked against the deployed code.
audience: both
section: overview
order: 8
date: 2026-12-01
---

# What DMF is, and what it is not

This page exists because "DeFi" and "reserve vault" get used interchangeably, and they are not the same
thing. Everything below describes what the deployed contracts do. Each claim is checkable against
`protocol/addresses.md`, `protocol/fee-mechanism.md`, and the ABIs in `reference/contract-abis/`.

## What DMF is

DMF is a reserve vault and a wallet interface for that vault. Each vault holds one named reserve:

| Deployment | Vault | Reserve |
|---|---|---|
| Celo | dmfGOLD | XAUt0 (Tether Gold on Celo) |
| Celo | dmfUSD | USDT (Tether USD) |
| Base | dmfUSD | USDC |

XAUt0 is the chain-interoperable version of XAU₮. Tether's own note (2 February 2026) states that XAUt0
is **not issued by Tether** and that it is available in Mini Apps through a third party. MiniPay lists it
as "Tether Gold on Celo". USDT, by contrast, is issued by Tether.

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
commission: on Base it is minted as dmfUSD to the operations-fee recipients, and on Celo as vault shares
to the fee recipient. In neither case is reserve paid out of the vault. See `protocol/fee-mechanism.md`.

## On Celo, gold purchases can use one extra contract

On Celo, a gold purchase can use one extra DMF contract, so it is named here. DmfZap
(`0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e`) buys the vault shares in a single transaction.

- If you pay with the reserve token, it sends that token straight to the vault.
- If you pay with another token, it sends that token to a swap venue and forwards the reserve it receives
  on to the vault.
- The shares are transferred to you, and any of your payment the swap does not use is returned to you.
- DmfZap keeps no balance of its own.

The venue has to be on the contract's allow-list, which the owner sets with `setVenue`. An unlisted venue
makes the transaction revert. The transaction also reverts if the swap returns less reserve than you
required, or if the vault mints fewer shares than you required. A payment token that delivers less than its
stated amount is rejected too, rather than silently priced lower.

DMF does not run those venues, and DMF does not run a liquidity pool. A bridge or a swap you open on
another website is a separate service: it is not this vault, and it is not DmfZap.
