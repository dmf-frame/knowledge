---
title: "System Architecture"
description: "Technical overview of the architecture on both deployments: the Base dmfUSD contract and the Celo vaults, the reserve each holds, and how supply and price are tracked."
audience: both
section: overview
date: 2026-12-01
---

# System Architecture

DMF runs on two chains, and they are separate deployments with no shared state. On Base there is a single,
immutable contract that holds USDC and issues dmfUSD. On Celo there are two vaults and one convenience contract:
dmfGOLD, backed by XAUt0, and dmfUSD, backed by USDT. The same design holds on both — a contract that holds a
reserve and issues shares against it — but the contracts, the reserves and the addresses are not the same, and a
balance does not move between them.

| Deployment | Contracts | Reserve | Shares |
|---|---|---|---|
| Base (8453) | dmfUSD | USDC | dmfUSD |
| Celo (42220) | dmfGOLD, dmfUSD, DmfZap | XAUt0 for dmfGOLD, USDT for dmfUSD | the vault token itself |

[Deployed contract addresses](../protocol/addresses.md) lists every address for both chains. The rest of this
page describes the Base contract first, because it is the one most integrators meet, then the Celo vaults.

## The Base contract

DMF uses one main contract deployed on Base. This single contract does everything: holds the USDC reserves, mints and burns dmfUSD, and tracks the total supply. It's immutable — no upgrade buttons, no admin backdoors. All state changes happen through public functions that anyone can call.

The contract follows the ERC-20 standard for dmfUSD, which means it works out of the box with every wallet, exchange, and DeFi protocol on Base.

## How the Base contract connects to USDC

USDC is the only thing backing dmfUSD. Here's how it works:

- **Buying**: USDC moves from your wallet to the contract via the standard `transferFrom` mechanism, and you receive dmfUSD.
- **Refunding**: You send dmfUSD back to the contract and USDC moves from the contract to your wallet.
- **While you hold dmfUSD**: The USDC just sits in the contract. No wrapping, no lending, no yield farming — it's just USDC, untouched.

No intermediate tokens. No wrapped assets. No yield-bearing derivatives. Pure, simple USDC.

## How reserves work on Base

The contract maintains one USDC reserve pool. All deposited USDC stays put until someone refunds. The contract never lends, invests, or does anything fancy with the reserves. They're fully liquid at all times, which means every refund request can be satisfied immediately (you just pay your own gas).

The full-backing rule is enforced in code:

```
USDC Balance of Contract >= Total Supply of dmfUSD
```

This check runs on every buy and every refund. If it would ever be violated, the transaction simply reverts. No exceptions.

## Supply tracking on Base

The total dmfUSD supply is tracked through the standard ERC-20 `totalSupply` variable. Buying increases it, refunding decreases it. The only extra mint is the operations fee: 40% of the 0.25% buy/refund fee (0.10%) is minted as dmfUSD to the operations recipients (`DevCommissionMinted`, `_mintDevCommissionDmfUsd`). There is no admin mint, no rewards program, and no inflation beyond that fee split.

## Transaction Flow

Here's what happens under the hood:

1. **Buy** — You approve USDC spend → call `buy(usdcAmount)` → contract pulls USDC from you → creates dmfUSD and sends it to you → logs a Transfer event.
2. **Refund** — You call `refund(tokenAmount)` → contract burns your dmfUSD → sends you USDC → logs a Transfer event.
3. **Transfer** — Standard ERC-20 transfer of dmfUSD between wallets. Nothing special — just a regular token transfer.

The contract also exposes an ERC-4626-style **read-only quote** surface (`asset()`, `totalAssets()`, `convertToShares`, `convertToAssets`, and the `preview*` / `max*` helpers) for integrators. It is not an ERC-4626 implementation — there is no `deposit()`, `mint()`, `withdraw()` or `redeem()`. The state-changing entry points are `buy()` and `refund()`.

## The Celo deployment

Celo is the same idea with a different reserve. Three contracts are live on chain ID 42220:

- **dmfGOLD** `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` holds XAUt0 and issues dmfGOLD shares.
- **dmfUSD** `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` holds USDT and issues the Celo dmfUSD shares.
- **DmfZap** `0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e` is a convenience contract: one transaction, one buy.

Two things differ from Base, and both matter to an integrator:

1. **The commission is shares, not tokens.** On Base, 40% of the fee is minted as dmfUSD to the fee recipients.
   On Celo, 10/25 of the capped fee is minted as vault shares to `devFeeRecipient` at the pre-call price, and
   15/25 stays in the vault as reserve. No reserve token is paid to that address.
2. **`totalAssets()` is not `balanceOf`.** A reserve token sent straight to a Celo vault stays in the token
   balance and does not enter the share price. `RESERVE.balanceOf` can therefore sit above `totalAssets()`, and
   the price is the ratio of `accountedReserves` to `totalSupply`, never a market feed.

Both reserves and both share tokens report 6 decimals. The vault constructor reverts unless the reserve reports
6, so a client that assumes 18 will be wrong on every amount. Full detail is in
[Celo contracts](../protocol/celo-contracts.md) and [Celo network configuration](../reference/celo-network-config.md).

## Key Properties at a Glance

- **No admin powers over funds**: Once deployed, nothing can mint, freeze, pause, or upgrade. On Base an active owner can only set the two operations-fee recipients (`setDevFeeRecipients`); on Celo, `setDevFeeRecipient` and, on the zap, venue curation. No owner call can move the reserve.
- **No pause function**: Buying and refunding are always available, 24/7.
- **No blacklist**: All addresses are treated equally.
- **No oracles**: The contract doesn't need any external price feeds.
- **Minimal surface area**: The contract only has the functions needed for buy, refund, and ERC-20 compliance. Less code = fewer bugs.
