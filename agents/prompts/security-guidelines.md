---
title: DMF Security Review Prompt
description: Reusable prompt template for reviewing an integration on either deployment, including the checks that differ between Base and Celo.
audience: ai
section: agents
order: 6
---

# DMF Security Review Prompt

## Review Scope

Analyze the following {codeType} for security issues related to a DMF integration. State which deployment the integration targets — Base or Celo — and review it against that deployment's facts.

## Security Checklist

### Contract And Address Safety

- [ ] Are all contract addresses verified against official DMF deployment addresses?
- [ ] Is the app pointed at the right chain for the asset it handles (Base 8453, Celo 42220)?
- [ ] Are the reserve and share decimals handled as 6 — on both chains, for USDC, USDT, XAUt0, dmfUSD, dmfGOLD?
- [ ] On Celo, is backing read from `totalAssets()` rather than `balanceOf`?
- [ ] Are return values and failed transactions handled safely?

### Buy / Refund Flow Safety

- [ ] Is the reserve allowance checked before buy (USDC on Base, USDT or XAUt0 on Celo)?
- [ ] Is the share balance checked before refund, and is `burn()` not mistaken for the redeem path?
- [ ] Are displayed fees consistent with 0.25%, capped per deployment (20 USDC · 20 USDT · 0.005 XAUt0)?
- [ ] Is the fee split described per deployment — 60/40 with a dmfUSD mint on Base, 15/25 retained and 10/25 minted
      as shares on Celo?
- [ ] On Celo, are `minShares` and `minReserveOut` set when calling the vault or DmfZap, rather than left at zero?

### Backing Verification

- [ ] On Base, is backing calculated from the live USDC balance of the dmfUSD contract?
- [ ] On Celo, is backing calculated from `totalAssets()` on the correct vault, with `totalSupply()` read from the
      same vault?
- [ ] Is the chain of every address in the UI or config explicit, so a Base address is never used on Celo?
- [ ] Does the UI avoid implying a fixed peg or market-price guarantee?

### Integration Security

- [ ] Are RPC endpoints using HTTPS/WSS?
- [ ] Are private keys stored outside code?
- [ ] Are secrets excluded from logs and client bundles?
- [ ] Are route quotes refreshed before transaction submission?
- [ ] If DmfZap is used, is the venue address one the contract's owner has curated, and does the integration handle
      `VenueNotAllowed`?

## Explicit Non-Findings For Current dmfUSD

Do not review current dmfUSD as if it has:

- oracle price feeds,
- debt positions,
- collateral-ratio thresholds,
- liquidation flows,
- pause/circuit-breaker mechanics.

If these appear in docs or code comments, flag them as stale/outdated content.

## Output Format

```text
## Findings Summary
- Critical: {count}
- High: {count}
- Medium: {count}
- Low: {count}

## Detailed Findings
1. [SEVERITY] Title, description, impact, recommendation.
```
