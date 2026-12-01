---
title: Verification Notes (editorial)
description: The points where an early fact sheet and the deployed contracts disagreed, and which one the documents follow.
audience: ai
section: meta
order: 9
date: 2026-12-01
---

# Verification Notes

These are the places where a task fact sheet claimed one thing and the contracts, the ABI or a live read showed
another. The documents follow the contract in each case. Recorded so the same wrong claim is not reintroduced.

- **protocol/celo-contracts.md** — the task fact sheet says the fee is taken in the reserve token and does not describe a split. The vault source and previewFees split the capped fee 10/25 minted as shares and 15/25 retained as reserve. Reserve is not sent to the recipient.
- **protocol/celo-contracts.md** — the task fact sheet calls the complete owner list "venue curation" and "two-step ownership transfer", and says nothing else. The vault ABI also has setDevFeeRecipient. The zap ABI transfers ownership in one call and has no acceptOwnership.
- **protocol/celo-contracts.md** — the task fact sheet labels 0x7C5F7c1735abc99e999684d97b9e0d77b662efe8 as owner and deployer. The review evidence and a 2026-11-27 owner() read on all three contracts return 0x775B9ddcDB777b6A79aD0B2FdeEd7f33a2ae4568. The 0x7C5F address matches the deployment sender in the review cover.
- **education/celo-verifying-backing.md** — the task says to compare the reserve token balance with supply. The vault prices off accountedReserves, returned by totalAssets(). A direct transfer stays in balanceOf and is not credited to the price. The steps above ask for both reads.
- **guides/for-developers-celo.md** — the task fact sheet says XAUt0 has 8 decimals. The live token at the address above reports 6, which is also what the constructor requires. The gold fee cap of 0.005 XAUt0 is 5,000 raw units at 6 decimals. Live feeCap() on dmfGOLD is 5000. Live feeCap() on the Celo dmfUSD is 20000000, which is 20 USDT at 6 decimals.
