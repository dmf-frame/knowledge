---
title: DMF Bot Integration Guide
description: Technical guide for read-only monitoring and information bots, on either deployment, including which read gives the backing on Celo.
audience: ai
section: agents
order: 4
---

# DMF Bot Integration Guide

## Overview

This guide covers read-only monitoring and information bots. It applies to both deployments; where a read differs
between them, both are given.

Current dmfUSD does not use a legacy collateralized-debt automation model.

## Supported Bot Types

### 1. Reserve Monitor Bot

- **Base:** read `USDC.balanceOf(dmfUSD)` and `totalSupply()`, and compute the ratio from those two. On Base the live
  balance *is* the reserve.
- **Celo:** read `totalAssets()` and `totalSupply()` on each vault — dmfGOLD (reserve XAUt0) and dmfUSD (reserve
  USDT). Do **not** use `balanceOf` for this: a reserve token sent straight to a Celo vault sits outside the
  accounted reserve, so `balanceOf` overstates backing.
- All amounts on both chains are 6-decimal. A ratio computed without that assumption will be out by 10^12.
- Alerts only on unexpected data or RPC failures, not liquidation thresholds.

### 2. Information Bot

- Answers support questions from current DMF Knowledge docs.
- Explains buy, refund, backing, fees, contract addresses, and verification.
- Does not hold private keys.
- Does not execute transactions for users.

### 3. Chain-aware information bot

- Takes the chain as an explicit parameter rather than inferring it. The two chains share token names, not
  contracts, so an answer without a chain is ambiguous.
- Returns the right address table for that chain, and says so when a question is about the other one.
- Never answers a MiniPay availability question with "yes": DMF is not listed in MiniPay yet, and the app runs at
  app.dmfam.org.

### 4. Route Monitor Bot

- Monitors multi-chain route availability if connected to the app/API.
- Reports live route fees and chain/token availability from the live source.
- Does not invent chain counts, token support, or route costs.

## Security

- Keep API keys in environment variables or a secret manager.
- Never log private keys, seed phrases, or user secrets.
- Use read-only RPC access wherever possible.
- For any transaction-capable bot, use a dedicated wallet with limited funds and explicit human approval.

## Unsupported For Current dmfUSD

Do not build or describe:

- legacy collateralized-debt automation,
- price-feed maintenance bots,
- debt-position monitors.
