---
title: "Key Concepts"
description: "The core concepts behind DMF, as they hold on both deployments: buy and refund, the growing backing ratio, on-chain reserves, immutable contracts, and non-custodial design."
audience: both
section: overview
date: 2026-12-01
---

# Key Concepts

## Buy

Buying is how the token comes into existence. You send the reserve token to the contract via `buy(amount)`, and
it issues shares to your wallet. Anyone holding the reserve and a wallet on that chain can do it — no
application, no approval, no questions asked.

| Deployment | You send | You receive | Fee |
|---|---|---|---|
| Base | USDC | dmfUSD | 0.25%, capped at 20 USDC |
| Celo, gold vault | XAUt0 | dmfGOLD | 0.25%, capped at 0.005 XAUt0 |
| Celo, dollar vault | USDT | dmfUSD (Celo) | 0.25%, capped at 20 USDT |

The cap is a fixed amount in reserve units: above it the fee stops growing. Because 0.25% of 8,000 is 20, the
dollar cap binds at 8,000 USDT; for gold, 0.25% of 2 is 0.005, so it binds at 2 XAUt0. On the gold vault the
buy can also be routed through DmfZap in a single transaction.

## Refund

Refunding is the reverse: you send the shares back to the contract via `refund(tokenAmount)` and get the
reserve token in return. The contract burns the shares, permanently removing them from circulation. Like
buying, it is permissionless — any holder can do it at any time. The same 0.25% fee, capped at the same amount
in reserve units, is subtracted from what you receive; it is never variable or discretionary, and no owner call
can change the rate or the cap. The ability to always refund is the core promise of the protocol, and it is
baked into the code on both deployments.

## USDC Backing (Always at Least 1:1, Growing Over Time)

Every token is backed by the reserve token held in its own contract. On Base that is USDC behind dmfUSD. On
Celo there are two vaults with different reserves: XAUt0 behind dmfGOLD and USDT behind dmfUSD. See
[Celo and MiniPay](celo-and-minipay.md).

The backing ratio starts at 1.0 at launch and increases as fees accumulate, but **how the fee is split differs
by deployment**:

- On Base, 60% of the fee stays in the contract as additional USDC backing, and the other 40% is minted as
  dmfUSD to the operations fee recipients. A share of the external BlockchainBridge swap and bridge service's
  fee income is also donated to the reserve.
- On Celo, 15/25 of the capped fee stays in the vault as reserve, and 10/25 is minted as vault shares to
  `devFeeRecipient` at the pre-call price. No reserve token leaves the vault for that address.

This isn't a marketing slogan — it's an invariant enforced by the smart contract. The total USDC balance must always equal or exceed the total dmfUSD supply. This rule prevents any possibility of undercollateralization. The protocol was deliberately designed without leverage, lending, or yield-generating schemes that could weaken this ratio.

## On-Chain Reserves

All reserves live on-chain in the contract's own balance. No off-chain bank accounts, no custodians, no trusted
third party managing the money. Anyone can verify them: the USDC balance against the dmfUSD supply on BaseScan
for Base, and on Celoscan or Celo Blockscout for the two Celo vaults.

One caution applies on Celo only: the share price reads `accountedReserves`, which `totalAssets()` returns. A
reserve token sent straight to the vault stays in the token balance and does not enter that number, so
`balanceOf` can sit above `totalAssets()`. Use `totalAssets()` when you compare reserves to supply. On Base the
same read is `totalAssets()` as well.

Verification is in-house and automated; see the Security section.

## Immutable Contracts

The DMF smart contracts are frozen in time. Once deployed, the fee rates, backing rules, and user entry points cannot be changed. There is no upgrade proxy, no pause, no freeze, and no admin mint. An owner remains and its powers are narrow and fixed. On Base it can only call `setDevFeeRecipients`, which
changes who receives the operations fee and how it is split. On Celo it can call `setDevFeeRecipient` on either
vault, and on DmfZap it curates the venues the zap may route through with `setVenue`. None of those calls can
change a fee rate, change a cap, mint shares out of nothing, freeze a balance, or stop a refund. Want to verify?
Check the source on BaseScan for Base and on Celoscan for Celo — no upgradeable patterns. What you see is what you get, permanently.

## Non-Custodial

DMF is non-custodial through and through. You hold your dmfUSD in your own wallet, and the USDC reserve is held by the smart contract itself — not by any company, team, or individual. There's no KYC, no whitelist, no approval process, and no DMF key that can freeze your balance, block a refund, or move the reserve. The protocol treats everyone equally and never plays gatekeeper. The dependencies that remain are the ones every on-chain asset has: the host network, and the issuer of the
reserve token — Circle for USDC on Base, Tether for USDT on Celo, and whoever provides XAUt0 (which
Tether states it does not issue) — any of which can act against an address at its token contract. Inside DMF there is no issuer, admin, or counterparty that can refuse to pay you — the code is the only counterparty.
