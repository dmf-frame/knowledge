---
title: "Understanding Fees"
description: "How buy and refund fees work, on Base and on Celo: the rate, the cap in each reserve, where each part of the fee goes, and what it costs in gold."
audience: human
section: education
date: 2026-12-01
---

# Understanding Fees

The DMF protocol charges small fees when you buy or refund, on every deployment. Let's break down what they are,
why they exist, and how they work — in plain English.

The rate is the same everywhere: **0.25%**, on the way in and on the way out. What changes is the reserve you pay
in and the maximum fee, because that maximum is a fixed amount of the asset, not a fixed amount of dollars.

## Why Fees at All?

Good question. These fees cover the real costs of running the protocol:

- Smart contract development and in-house security testing
- Ongoing monitoring to keep things safe
- Infrastructure like RPC endpoints and hosting
- Future development and growing the ecosystem

The key word here is **small**. Fees are intentionally kept low so dmfUSD is practical for everyday use — not a tax, just a tiny cost of doing business.

## The Buy Fee

When you deposit USDC to buy dmfUSD, a small fee comes out of your deposited USDC before the dmfUSD is created.

**Example**: Say the buy fee is 0.25% and you deposit 1,000 USDC:
- Full 1,000 USDC enters the contract
- Fee: 2.50 USDC (0.25%)
- You receive: 997.50 dmfUSD
- Operations mint: 1.00 dmfUSD (0.10% of the deposit)
- Unminted backing: 1.50 USDC (0.15%) stays in the contract automatically

The full USDC deposit sits in the contract. You receive fewer dmfUSD than USDC deposited, and the operations share is minted as dmfUSD. The unmatched USDC is extra backing.

### The same fee on Celo

Celo has two vaults, and the cap is different in each because the assets are different:

| Vault | You pay in | Maximum fee | That cap is reached at |
|---|---|---|---|
| dmfGOLD | XAUt0 | 0.005 XAUt0 | 2 XAUt0 |
| dmfUSD (Celo) | USDT | 20 USDT | 8,000 USDT |

**Gold example**: you buy 1 XAUt0 of gold. The fee is 0.25% of it — 0.0025 XAUt0 — which is under the cap, so you
receive 0.9975 worth of shares. Buy 10 XAUt0 and the fee stays at 0.005: the cap, not 0.025.

**Dollar example on Celo**: you buy 1,000 USDT. The fee is 2.50 USDT and you receive 997.50 in shares, exactly as
on Base.

One difference matters when you read the fee split: on Celo the operations part is **minted as vault shares** to
the fee recipient, priced at the price before your call. Your own share count is unaffected by that mint.

## The Refund Fee

When you cash out dmfUSD back to USDC, a small fee comes out of the USDC you receive.

**Example**: Say the refund fee is 0.25% and you refund 1,000 dmfUSD:
- dmfUSD burned: 1,000
- Fee: 2.50 USDC
- You get back: 997.50 USDC

Notice the fee comes out of the USDC withdrawal, not the dmfUSD you're burning. The contract keeps that fee USDC as part of its reserves.

## Where Does the Fee Money Go?

**On Base:** the 0.15% backing portion remains in the contract as USDC automatically on each `buy()` / `refund()`
— there is no separate claim step for that USDC. The 0.10% operations portion is minted as dmfUSD to the two fee
recipients (`DevCommissionMinted`). Recipients hold dmfUSD; they are not paid USDC from the reserve.

**On Celo:** 15/25 of the capped fee stays in the vault as reserve, and 10/25 is minted as vault shares to
`devFeeRecipient` at the pre-call price. No reserve token is paid to that address — the recipient holds shares in
the same vault as everyone else, which is why the reserve never leaves for them.

Because the contract is immutable (no upgrades, no changes), the fee logic is locked in at deployment. The rates can't be changed after the fact — what you see is what you get, forever.

## Total Transparency

Every fee is visible on-chain. When you call the buy or refund function, the fee is calculated the same way every time, and it's right there in the transaction data. You can see exactly how much was deducted by checking the transaction on BaseScan, or on Celoscan for the Celo
vaults.

The contract also has read functions that let you check the current fee rates before you do anything — no surprises.

## Quick Summary

| Deployment | Operation | Fee | Maximum per transaction |
|---|---|---|---|
| Base | Buy dmfUSD | 0.25% (25 bps) | 20 USDC |
| Base | Refund to USDC | 0.25% (25 bps) | 20 USDC |
| Celo | Buy or refund dmfUSD | 0.25% (25 bps) | 20 USDT |
| Celo | Buy or refund dmfGOLD | 0.25% (25 bps) | 0.005 XAUt0 |
| Both | Transfer | Free | — |

A transfer costs nothing because it never touches the reserve. Below a principal of 400 atoms — 0.0004 USDT or
0.0004 XAUt0 — the fee rounds down to zero.

Fees are transparent, predictable, and locked in forever. The owner cannot change the rate or the cap on either
deployment. They're designed to be low enough for daily use while keeping the protocol sustainable.
