---
title: "Celo Fees"
description: "The 0.25% mint and redeem fee on Celo, the absolute cap, and the dust band where the fee rounds to zero."
audience: human
section: education
date: 2026-11-27
---

# Celo Fees

Buying dmfGOLD or dmfUSD on Celo, and redeeming either one, costs a fee of 0.25%. The fee is calculated on the reserve token you pay in or receive back. Gold uses XAUt0. Dollars use USDT. The same 0.25% applies on the way in and on the way out.

The fee has a hard cap per operation. On the gold vault the cap is 0.005 XAUt0. On the dollar vault the cap is 20 USDT. Past the size where that cap is reached, a larger trade pays the same fee, not a larger one.

Part of the fee stays in the vault as extra reserve. Part is new shares minted to an operations address. The reserve token itself is not paid out to that address. The rate and the cap are fixed in the deployed contract. The owner cannot change them.

The figures below are illustrative arithmetic on that rate and those caps. They are not a record of a trade, and they are not a quote from the app.

## A small amount and a large amount

0.25% is 0.0025 times the principal. The cap replaces that result once the result would be larger than the cap.

| Vault | Principal (illustrative) | 0.25% before the cap | Fee you actually pay |
|-------|--------------------------|----------------------|----------------------|
| dmfGOLD | 0.1 XAUt0 | 0.00025 XAUt0 | 0.00025 XAUt0 (cap does not apply) |
| dmfGOLD | 10 XAUt0 | 0.025 XAUt0 | 0.005 XAUt0 (the cap) |
| dmfUSD | 100 USDT | 0.25 USDT | 0.25 USDT (cap does not apply) |
| dmfUSD | 20,000 USDT | 50 USDT | 20 USDT (the cap) |

The gold cap starts to bind at 2 XAUt0, because 0.25% of 2 XAUt0 is 0.005 XAUt0. A buy larger than that still pays 0.005 XAUt0.

The dollar cap starts to bind at 8,000 USDT, because 0.25% of 8,000 USDT is 20 USDT. A buy larger than that still pays 20 USDT.

For a large buy, the cap is the whole point. The fee stops growing. A 20,000 USDT illustration pays 20 USDT, which is 0.10% of that principal, not 0.25%.

## Where the fee rounds down to zero

Both reserve tokens on this deployment use 6 decimals. An atom is the smallest unit, one millionth of one XAUt0 or of one USDT.

Below a principal of 400 atoms the fee rounds down to zero. The band is 1 to 399 atoms. At 6 decimals, 399 atoms is 0.000399 of the reserve token. This is a known edge of the integer fee maths. It is not a discount, and it is not something the app offers.

400 atoms is 0.0004 of the reserve token. From that size upward the fee can be non-zero, still subject to the caps above.

How to buy and redeem in the app is in [How to use DMF in MiniPay](celo-how-to-use-minipay.md). The contract form of the same fee is in [Celo contracts](../protocol/celo-contracts.md).
