---
title: Fee Mechanism
description: "The 0.25% buy and refund fee on both deployments: the per-chain cap, the per-chain split, and worked examples for USDC, USDT and XAUt0."
audience: both
section: protocol
order: 3
---

# Fee Mechanism

DMF uses a deterministic fee model designed to keep accounting simple and strengthen backing over time.

## Fee caps by deployment

The 0.25% rate is the same everywhere. The cap is expressed in each deployment's own reserve units, so it is a
different number on each chain. Never state a cap in dollars without naming the deployment it belongs to.

| Deployment | Reserve | Cap | Contract read (2026-12-01) |
|---|---|---|---|
| Base dmfUSD | USDC | 20 USDC | `MAX_VARIABLE_FEE_USDC()` = 20,000,000 at 6 decimals |
| Celo dmfUSD | USDT | 20 USDT | `feeCap()` = 20,000,000 at 6 decimals |
| Celo dmfGOLD | XAUt0 | 0.005 XAUt0 | `feeCap()` = 5,000 at 6 decimals |


## Variable Fee (Protocol Fee)

Applied to both buy (mint) and refund (burn) operations, on every deployment.

- **Total fee**: 0.25% (25 bps) of the principal amount, in the reserve token.
- **Cap**: a fixed amount per deployment, in that deployment's reserve units — see the table above.
- **Split on Base**: 0.15% (15 bps) stays in the contract as additional USDC backing and no dmfUSD is minted for
  it; 0.10% (10 bps) is the Operations portion, **minted as dmfUSD** to the two fee recipients from USDC that stays
  in the contract. No USDC is paid out to those addresses.
- **Split on Celo**: 15/25 of the capped fee stays in the vault as reserve; 10/25 is the Operations commission,
  **minted as vault shares** to `devFeeRecipient` at the pre-call price. No reserve token leaves the vault for that
  address.

### Formula

```
totalFee = min(amount * totalFeeBps / 10000, maxVariableFeeUsdc)
devFee   = totalFee * DEV_FEE_BPS / TOTAL_FEE_BPS
backing  = totalFee - devFee
```

### Parameters (Base contract)

| Parameter | Value | Meaning |
|-----------|-------|---------|
| `TOTAL_FEE_BPS` | 25 | 0.25% total fee |
| `DEV_FEE_BPS` | 10 | 0.10% Operations portion, equal to 40% of the total fee |
| `MAX_VARIABLE_FEE_USDC` | 20,000,000 | 20 USDC at 6 decimals |

The Celo vaults carry the same rate with the same 10/25 split and their own caps (5,000 raw XAUt0,
20,000,000 raw USDT); the parameter names there are `feeCap()` rather than `MAX_VARIABLE_FEE_USDC`.

### Allocation

- **Base:** 60% of the total fee (0.15% of the transaction) stays as excess USDC backing and raises the ratio;
  40% (0.10%) is minted as dmfUSD to Operations.
- **Celo:** 60% of the capped fee (15/25) stays in the vault as reserve; 40% (10/25) is minted as vault shares to
  `devFeeRecipient`. The share count is priced at the pre-call backing-per-share, so the mint does not move the
  price the caller receives.

## Cross-Chain Integration Notes

For direct buy and refund flows the 0.25% fee applies, capped in that deployment's reserve units. The cap is
**not** the same number on every chain, so an integration that hard-codes one is wrong on the others. Route costs
for a swap or a bridge happen outside DMF and must be taken from the live quote of the service performing them.

The fee is also calculated in the reserve token, not in US dollars: on the gold vault it is XAUt0, so the dollar
value of the cap moves with the gold price.

## Worked Examples — Base dmfUSD (USDC)

| Buy/Sell Amount | Fee (0.25%) | Capped? | Operations (40%) | Backing (60%) | Net Received |
|----------------|-------------|---------|------------------|---------------|--------------|
| 10 USDC | 0.025 | no | 0.010 | 0.015 | 9.975 dmfUSD |
| 100 USDC | 0.25 | no | 0.10 | 0.15 | 99.75 dmfUSD |
| 1,000 USDC | 2.50 | no | 1.00 | 1.50 | 997.50 dmfUSD |
| 10,000 USDC | 20.00 | yes, at the cap | 8.00 | 12.00 | 9,980 dmfUSD |
| 100,000 USDC | 20.00 | yes | 8.00 | 12.00 | 99,980 dmfUSD |

## Worked Examples — Celo

Dollar vault (USDT, cap 20 USDT — binds at 8,000):

| Principal (USDT) | Fee (0.25%) | Capped? | Commission (10/25) | Retained (15/25) |
|---|---|---|---|---|
| 100 | 0.25 | no | 0.10 | 0.15 |
| 8,000 | 20.00 | at the cap | 8.00 | 12.00 |
| 100,000 | 20.00 | yes | 8.00 | 12.00 |

Gold vault (XAUt0, cap 0.005 XAUt0 — binds at 2 XAUt0):

| Principal (XAUt0) | Fee (0.25%) | Capped? | Commission (10/25) | Retained (15/25) |
|---|---|---|---|---|
| 0.5 | 0.00125 | no | 0.0005 | 0.00075 |
| 2 | 0.005 | at the cap | 0.002 | 0.003 |
| 10 | 0.005 | yes | 0.002 | 0.003 |

Below a principal of 400 atoms (0.0004 USDT, or 0.0004 XAUt0) the fee rounds down to zero. The commission column
is minted as vault shares to `devFeeRecipient`, not paid out in the reserve token, and it is priced at the
pre-call backing-per-share.

## Why This Matters

- The backing ratio is exactly 1.0 before the first buy (no supply, no reserve) and above 1.0 from the first buy
  onward: the retained share stays in the contract as reserve, while the Operations share is minted as dmfUSD on
  Base and as vault shares on Celo — both priced at the pre-call ratio, so backing-per-token rises on every buy and
  every refund.
- As more users trade, the backing ratio increases.
- The cap protects large transactors from disproportionate fees, and it is denominated per deployment so the same
  protection holds in gold as well as in dollars.
- The split is a structural invariant, verified by testing and by formal verification on both deployments.
