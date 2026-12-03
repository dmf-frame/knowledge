---
title: White Paper
description: "The DMF white paper: how dmfUSD works, the fee split, backing and reserves, contract architecture, minimums and Celo deployment."
audience: both
section: overview
order: 7
date: 2026-12-01
---

# White Paper

_Moved from dmfam.org/white-paper on 2026-12-01, so the technical detail lives with the other reference material instead of on the marketing site._

## Overview

DMF (Digital Monetary Framework) is a non-custodial protocol on Base that issues dmfUSD — a fully USDC-backed digital token. Every dmfUSD in circulation is directly backed by USDC held in an immutable smart contract. No rehypothecation, no leverage, no governance to change the rules.

A separate deployment on Celo issues dmfGOLD against XAUt0 and dmfUSD against USDT. It is described under Celo deployment; the contracts there are not the Base dmfUSD, and a balance does not move between the chains inside either app.

## How It Works

### 1. Mint (Buy)

Deposit USDC into the dmfUSD contract. The contract creates an equal amount of dmfUSD minus a 0.25% fee (capped at 20 USDC). Put in 1,000 USDC, receive dmfUSD net of fee. The USDC stays in the contract — unloaned, uninvested, untouched.

### 2. Hold

dmfUSD is a standard ERC-20 token on Base with 0% transfer fees. Hold it, send it, use it in any DeFi application. Your USDC backing remains in the contract, verifiable on-chain at any time.

### 3. Redeem (Sell)

Burn dmfUSD back to the contract at any time. Receive USDC minus the same 0.25% fee (capped at 20 USDC). The process is permissionless — no asking, no waiting, no gatekeepers.

## Fee Structure

| Detail | Value |
|---|---|
| Total fee | 0.25% (25 bps) |
| Cap | 20 USDC per transaction |
| To backing (60%) | 0.15% retained in USDC |
| Operations (40%) | 0.10% in dmfUSD |
| Transfers | 0% |

On Celo the same 0.25% applies with its own caps, read from the contracts: 20 USDT for dmfUSD and 0.005 XAUt0 for dmfGOLD. Each cap is denominated in that vault's reserve asset, so the three numbers are not interchangeable.

The backing fee is never minted as dmfUSD — it stays as USDC in the contract, systematically increasing backing-per-token over time for all holders.

## Backing & Reserves

100% on-chain. The contract holds USDC equal to the total dmfUSD supply at all times. Backing is calculated as USDC.balanceOf(contract) / dmfUSD.totalSupply() — a live check, no separate accounting variable.

Any USDC sent directly to the contract (donation, fees) instantly becomes backing. The protocol maintains full collateralization at every moment, enforced by contract code, visible to anyone on a block explorer.

## Contract Architecture

dmfUSD.sol inherits from standard OpenZeppelin contracts, ensuring battle-tested security and broad composability:

- ERC20 — standard token (6 decimals, matching USDC)
- ERC20Permit — gasless approvals via signed messages
- Vault-style quotes — read-only quote surface (asset, totalAssets, convertToShares/convertToAssets, preview and max helpers); not an ERC-4626 implementation
- ReentrancyGuard — protection on buy and refund
- Ownable2Step — 2-step ownership transfer (ownership only controls fee recipient addresses)

Cross-chain routing is provided by a separate external service, which covers 100+ chains. Those routes deliver into dmfUSD on Base; the DMF contracts themselves are deployed on Base and on Celo, and a balance does not move between them inside either app.

## Security

- Foundry: 60 tests (24 unit + 12 economic scenario + 16 fuzz + 8 invariant), 104M+ executed operations, 0 failures
- Certora Prover: 10 checks formally verified (math + system rule sets)
- Slither + Aderyn: 0 High findings

Full security report: dmfam.org/security

## Network

- Chain: Base Mainnet (chain ID 8453)
- Explorer: basescan.org
- dmfUSD: 0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7
- USDC: 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913

## Minimum Amounts

- Buy: 0.1 USDC (interface minimum — the contract itself only rejects zero amounts)
- Sell: 0.1 dmfUSD (same)

## Celo deployment

Base is not the only deployment. Two vaults run on Celo mainnet (chain ID 42220), and they are separate contracts from the Base dmfUSD with separate reserves. A balance does not move between the chains inside either app.

| Vault | Reserve | Address |
|---|---|---|
| dmfGOLD | XAUt0 (Tether Gold on Celo) | 0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf |
| dmfUSD | USDT (Tether USD) | 0x332df3474c68353cbE1eCa57D5418B34cbBC17F0 |

The mechanics are the same: a buy deposits the reserve and mints shares, a refund burns shares and returns the reserve minus the fee. Both tokens and both reserves use 6 decimals on this chain.

The fee is 0.25% with its own caps, read from the contracts: 0.005 XAUt0 for dmfGOLD and 20 USDT for dmfUSD. Of the capped fee, 10/25 is the operations commission and 15/25 stays in the vault as reserve. The commission is minted as shares to the fee recipient at the pre-call price; no reserve token is paid to that address.

Backing on Celo is priced from the reserve the vault has accounted through buys and refunds, exposed as totalAssets(). A reserve token sent straight to the vault sits in balanceOf but is not credited to that figure, so totalAssets() is the number to compare with totalSupply().

DmfZap (0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e) buys dmfGOLD shares in one transaction, routing through a venue the owner has curated on-chain. DMF does not operate that venue.

Owner powers are narrow and stated in full: there is no fee-changing power, no upgrade power, no pause power, and no admin mint. The owner cannot create shares out of nothing, cannot freeze a balance, and cannot stop redemptions. What the ABI exposes is setDevFeeRecipient (who receives commission shares, not how much), two-step ownership transfer on the vaults, and venue curation on the zap — plus renounceOwnership on each contract.
