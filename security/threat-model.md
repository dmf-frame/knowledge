---
title: Threat Model
description: "Residual risks for holders on both deployments: reserve-issuer risk, contract risk, the Celo vault and zap surface, and what no owner can do."
audience: both
section: security
order: 5
---

# Threat Model

This document describes the risks that remain on each deployment. The Base section comes first because it is the longer record; the Celo section covers what is different there.

## Smart Contract Risks

### Bug or Vulnerability

Despite extensive tests and formal verification, no software is guaranteed bug-free. A previously undetected vulnerability could lead to loss of funds.

**Mitigation**: Unit, fuzz, invariant, formal verification, and static analysis are used to reduce risk.

### Admin Key Compromise

The owner has limited powers, and ownership is **not** renounced. An active Ownable2Step owner can only call `setDevFeeRecipients` to update the two operations-fee recipients and their split. A compromised owner key could change those recipients — it cannot mint, freeze, pause, upgrade, or change fee rates or core behaviour.

**Mitigation**: The contract has no admin mint, no freeze function, and no pause function. The owner's only power on Base is `setDevFeeRecipients` (two operations-fee recipients and their split). This posture is documented in `overview/key-concepts.md` and `meta/wrong-claims.json`.

### Reentrancy

State-changing flows use reentrancy protection and checks-effects-interactions patterns.

## USDC Dependency

### USDC Depeg

dmfUSD is backed by USDC. If USDC loses value against USD, dmfUSD's USD-denominated value would reflect that reserve-asset risk.

**Mitigation**: DMF does not add leverage or debt on top of USDC. This is reserve-asset risk, not a DMF oracle/liquidation risk.

### USDC Freeze

Circle can freeze USDC at an address, including the dmfUSD contract. This could affect refunds while a freeze remains active.

**Mitigation**: This is systemic USDC risk. DMF uses native USDC on Base to minimize intermediary risk.

## Base Chain Risks

### Base Sequencer Failure

If Base has an outage, users cannot interact with dmfUSD until the chain recovers.

### Reorgs

Chain reorganizations could affect transaction ordering. The protocol relies on standard Ethereum finality.

## User-Side Risks

### Fee Miscalculation

Users who do not account for the 0.25% direct buy/refund fee may receive less than expected. The cap differs by
deployment — 20 USDC on Base, 20 USDT and 0.005 XAUt0 on the two Celo vaults — so an expectation set on one chain
can be wrong on another.

### Cross-Chain Mistakes

Sending assets directly to unsupported bridge or contract addresses can result in lost funds. Users should use documented DMF app flows.

### Wallet / Phishing

Users approving malicious contracts to spend dmfUSD or USDC could lose funds.

## Celo Deployment Risks

The Celo deployment carries everything above, with the reserve-asset dependency changed and three surfaces of its own.

### Two reserve assets, two sets of controls

dmfGOLD is backed by XAUt0 and the Celo dmfUSD by USDT. USDT is issued by Tether; XAUt0 is not — it is the
chain-interoperable version of XAU₮, and a third party makes it available in Mini Apps, so its controls sit
with that provider and with the issuer of the underlying gold token. A freeze, a depeg or an issuer failure
in either asset is a direct hit on that vault. This is reserve-asset risk of the same class as USDC on Base,
and DMF adds no leverage or debt on top of it.

### Gold price risk

dmfGOLD shares are a claim on XAUt0, not on a dollar amount. The fee is also charged in XAUt0. A holder's position
moves with the gold price, and the dollar value of the fee cap moves with it too.

### DmfZap and the venue it routes through

The zap buys shares in one transaction by swapping through an external venue. Three risks follow, and all three are
bounded by the contract rather than by trust:

- the venue must be on the owner's allow-list, so a compromised owner key could curate a hostile venue — but the
  caller's `minShares` and `minReserveOut` still have to be met, and an unmet minimum reverts the whole call;
- the swap itself is external to DMF: DMF does not operate the venue, does not run a pool, and does not control the
  price it returns;
- the zap keeps no balance, so funds do not accumulate in it, but a broken venue still means the transaction fails
  rather than proceeds at a bad price.

The zap's three value-flow properties are covered by tests, the live-fork suite and the replay — **not** by formal
proof. That is stated here because a reader deserves to know which of the two it is.

### Celo availability

As with Base, a chain outage or sequencer problem stops interaction until it clears. Reorg handling follows the
same finality assumptions.

## Risk Summary

| Category | Risk Level | Notes |
|---|---:|---|
| Smart contract bug | Low | Tests and verification reduce risk, but cannot eliminate it |
| Admin key compromise | Low | Owner can only set the two operations-fee recipients (`setDevFeeRecipients`); no mint, freeze, pause, or upgrade |
| USDC depeg | Medium | Same reserve-asset risk as holding USDC |
| USDC freeze | Low | Systemic to USDC ecosystem |
| Base chain outage | Low | All Base apps affected |
| User error | Medium | Mitigated by UI previews and clear docs |
| Celo: XAUt0 or USDT issuer freeze / depeg | Medium | Same reserve-asset risk as holding those tokens |
| Celo: gold price movement | Medium | Shares are a claim on XAUt0, not a dollar amount |
| Celo: zap venue curation | Low | Allow-list plus caller-stated minimums; an unmet minimum reverts |

DMF is designed to minimize trust assumptions. The most material risks are smart contract risk, reserve-asset risk, Base availability, and user-side wallet/transaction mistakes.
