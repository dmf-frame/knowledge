---
title: "How to Verify Celo Backing"
description: "How to check a Celo vault on Celoscan or Celo Blockscout: compare totalAssets() with totalSupply(), and why balanceOf is not that comparison."
audience: human
section: education
date: 2026-11-27
---

# How to Verify Celo Backing

Backing means the reserve token is held by the vault contract. It is not sitting in a company account, and it is not a promise from an operator. That is why you can check it yourself. Nobody has to publish a spreadsheet for the check to work.

**The check is `totalAssets()` against `totalSupply()`, not `balanceOf` against supply.** This matters on Celo and it is the one place where reading the reserve is different from Base.

You are checking one vault at a time. dmfGOLD is backed by XAUt0 only. The Celo dmfUSD is backed by USDT only. A balance in one vault says nothing about the other, and neither one is the Base dmfUSD contract.

## Addresses

Use the address the app shows, and match it to this list before you read a balance. The chain is Celo mainnet, chain ID 42220.

| What | Address |
|------|---------|
| dmfGOLD vault | `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` |
| dmfUSD vault | `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` |
| XAUt0, the gold reserve | `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` |
| USDT, the dollar reserve | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` |

Two explorers index this chain. Either one is enough.

- [https://celoscan.io](https://celoscan.io)
- [https://celo.blockscout.com](https://celo.blockscout.com)

If the address page looks empty, the explorer is usually on the wrong chain. BaseScan is a different chain. Chain settings are in [Celo network configuration](../reference/celo-network-config.md).

## Gold vault

1. Open the explorer and paste the dmfGOLD vault address, `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf`.
2. Read `totalAssets()`. That is the XAUt0 the vault has accounted through buys and refunds — the reserve that
   actually backs the shares. Read `totalSupply()`. That is the dmfGOLD shares in existence. Both use 6 decimals,
   so divide by 1,000,000 for whole units. Do not divide the XAUt0 figure by 100,000,000.
3. Compare them: `totalAssets()` must be at least `totalSupply()`. That comparison is the solvency check.
4. Only if you want to know whether someone sent tokens straight to the vault, open XAUt0 at
   `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` and read `balanceOf` for the vault address. That figure includes
   tokens sent directly, which the vault does not count, so `balanceOf` should be at least `totalAssets()` — a
   `balanceOf` above `totalAssets()` is normal, not extra backing for holders.

## Dollar vault

Repeat the same steps for the dollar vault.

1. Open `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` and read `totalAssets()` and `totalSupply()`. Compare them:
   the accounted USDT must be at least the shares.
2. Only then, if you want the unaccounted-token figure, open USDT at
   `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` and read `balanceOf` for the vault address.
3. USDT uses 6 decimals, and the Celo dmfUSD shares use 6 decimals. Compare the raw integers, or divide both by
   1,000,000.

`getBackingPerToken()` on either vault returns the accounted reserve per share, scaled by 1,000,000. When supply is zero it returns 1,000,000, which is the bootstrap ratio of one reserve unit per share unit.

## What a mismatch means

If `totalAssets()` is below `totalSupply()`, the accounted reserve does not cover the shares. A `balanceOf` that is
above `totalAssets()` is not a mismatch — it is tokens sent directly to the vault, outside its accounting. Screenshot the read, including the vault address you queried, and stop buying that vault until you have compared it with the addresses on this page.

The contract-level description of the same check is in [Celo contracts](../protocol/celo-contracts.md). Buying and redeeming in the app is in [How to use DMF in MiniPay](celo-how-to-use-minipay.md).

