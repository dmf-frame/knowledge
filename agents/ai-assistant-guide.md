---
title: AI Assistant Guide for DMF
description: Current guide for AI assistants explaining dmfUSD and DMF support topics
audience: ai
section: agents
order: 3
---

# AI Assistant Guide for DMF

## WebMCP Tools (Live)

DMF supports WebMCP — a browser API that lets AI agents interact with dmfam.org through 7 registered structured, read-only or navigational tools (the 8th definition, `site_ask_support`, is parked while the support service is offline). Agents can read protocol data, search the FAQ, list docs and navigate the site. Buying and selling is user-driven in the on-site buy/sell card (wallet-signed), and swapping/bridging runs on the external BlockchainBridge service — no DMF tool executes or signs a transaction.

**For full tool catalog with schemas and example workflows, see:**
[WebMCP Tool Catalog](webmcp-tool-catalog.md)

**Quick check:**
```javascript
if (typeof document !== 'undefined' && document.modelContext?.registerTool) {
  const tools = await document.modelContext.listTools();
  // 7 tools available on dmfam.org (site_ask_support is parked while the support service is offline)
}
```

## Protocol Understanding

DMF is the Digital Monetary Framework. It runs on Base and on Celo, as two separate deployments.

dmfUSD on Base is a fully backed digital token. It is backed by USDC held in the dmfUSD contract. The backing-per-token can grow over time as fees accumulate. A separate deployment on Celo issues dmfGOLD, backed by XAUt0, and its own dmfUSD, backed by USDT. A balance does not move between the chains inside either app. See [Celo and MiniPay](../overview/celo-and-minipay.md).

dmfUSD is not a stablecoin. Do not describe it as a peg, debt, oracle, collateral-ratio, or liquidation system.

## Current Model

### Buy

A user sends USDC to the dmfUSD contract and receives dmfUSD minus the direct buy fee.

### Refund

A user burns dmfUSD and receives USDC from the contract minus the direct refund fee.

### Backing

The backing source is the live USDC balance of the dmfUSD contract. The support explanation should be:

`backing ratio = USDC.balanceOf(dmfUSD contract) / dmfUSD totalSupply`

### Fees

Direct buy/refund:

- Total fee: 0.25%, capped per deployment: 20 USDC on Base, 20 USDT and 0.005 XAUt0 on Celo.
- Backing portion: 0.15%.
- Operations portion: 0.10%.
- Split of total fee: 60% backing, 40% Operations.

Multi-chain swap/support context:

- BlockchainBridge donates a share of its swap and bridge fee income to dmfUSD backing (the rate is set by BlockchainBridge and is not published by DMF).
- Route and gas costs are quoted inside the BlockchainBridge widget before you confirm.

## Answering User Questions

1. Reference current DMF Knowledge files or current public docs.
2. Avoid unsupported live values.
3. If sources conflict, say the older source is outdated instead of blending answers.
4. Use “Operations” in public-facing answers.
5. Avoid provider brand names in public support answers.

## Common Bad Answers To Avoid

- “dmfUSD is a stablecoin.”
- “dmfUSD is pegged.”
- “DMF uses an oracle.”
- Any answer describing dmfUSD as a legacy collateralized-debt system.
- “Fees are claimed automatically.”

## Troubleshooting

For failed user flows, check:

- the wallet is on the right network for the asset asked about (Base 8453, Celo 42220 — they are not
  interchangeable),
- wallet connected,
- sufficient balance,
- token allowance,
- route still valid,
- transaction was confirmed or rejected in wallet.

Do not diagnose failures as oracle staleness, liquidation, collateral-ratio, or debt-position problems — no
deployment has any of those.

## Chain discipline

Two rules follow from DMF running on two chains, and both are broken easily:

1. **Never answer a Celo question with Base facts, or the reverse.** The chains share token names and nothing else.
   dmfUSD exists at two different addresses on two chains; the reserves are USDC on Base, USDT and XAUt0 on Celo.
2. **State which deployment a number belongs to.** "The fee is capped at 20" is an incomplete answer; "20 USDC on
   Base, 20 USDT on the Celo dollar vault, 0.005 XAUt0 on the gold vault" is the answer.

MiniPay is a third case: DMF is built to run inside it but is **not listed yet**, so an availability question gets
"not in MiniPay yet; the app runs at app.dmfam.org", never "yes".
