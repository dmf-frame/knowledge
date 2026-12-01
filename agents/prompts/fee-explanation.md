---
title: DMF Fee Explanation Prompt
description: Reusable prompt template for explaining fees on either deployment, and the rule that stops an answer mixing the two.
audience: ai
section: agents
order: 5
---

# DMF Fee Explanation Prompt

## Current Fee Structure

DMF has three separate fee contexts. Do not mix them — an answer that quotes a Base cap for a Celo question is wrong.

## 1. Direct buy/refund on Base (USDC)

- Total fee: 0.25% of the transaction amount.
- Cap: 20 USDC maximum per transaction.
- Backing portion: 0.15% of the transaction amount, retained as USDC backing.
- Operations portion: 0.10% of the transaction amount.
- Split of total fee: 60% backing, 40% Operations.

Example:

```text
Buy/refund amount: 1,000 USDC
Total fee: 2.50 USDC equivalent
Backing portion: 1.50 USDC
Operations portion: 1.00 USDC equivalent
```

## 2. Direct buy/refund on Celo (USDT or XAUt0)

- Total fee: 0.25% of the transaction amount, in the reserve token.
- Cap: 20 USDT on the Celo dollar vault; 0.005 XAUt0 on the gold vault (dmfGOLD).
- Retained portion: 15/25 of the capped fee stays in the vault as reserve.
- Operations portion: 10/25, **minted as vault shares** to `devFeeRecipient` at the pre-call price. No reserve
  token is paid to that address.
- Below 400 atoms (0.0004 USDT or 0.0004 XAUt0) the fee rounds to zero.

Example (gold): buy 1 XAUt0 → fee 0.0025 XAUt0, under the cap; buy 10 XAUt0 → fee 0.005 XAUt0, the cap.

## 3. Multi-chain swap/support context

- Swap and bridge fees: charged by the external BlockchainBridge service, which donates a share of its fee income to dmfUSD backing (no fixed percentage is published).
- Route/provider costs vary by live route.
- Do not invent total route fees. Use the live app/API value.

## User-Facing Rules

- Use “Operations”.
- Name the chain whenever you state a cap or an address. Never say "the fee is capped at 20" without saying 20 of
  what, on which deployment.
- Do not describe the Celo commission as "paid out" — it is minted as shares.
- Do not say fees are claimed automatically.
- Do not describe dmfUSD as a stablecoin or peg.
- Do not mention liquidation, oracle, debt, or collateral-ratio fees.
