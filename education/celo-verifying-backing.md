---
title: "How to Verify Celo Backing"
description: "How to read a Celo vault's reserve balance and share supply on Celoscan or Celo Blockscout."
audience: human
section: education
date: 2026-11-27
---

# How to Verify Celo Backing

Backing means the reserve token is held by the vault contract. It is not sitting in a company account, and it is not a promise from an operator. That is why you can check it yourself. The explorer reads the contract's balance and the contract's supply. Nobody has to publish a spreadsheet for the check to work.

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
2. Read `totalSupply()`. That is the dmfGOLD shares in existence. The share token uses 6 decimals.
3. Open the XAUt0 token, `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff`. Read `balanceOf` and paste the dmfGOLD vault address. That is the XAUt0 sitting in the vault. This token also uses 6 decimals. Divide both raw numbers by 1,000,000 if you want whole tokens. Do not divide the XAUt0 figure by 100,000,000.
4. On the vault, also read `totalAssets()`. The vault prices shares from the reserve it has accounted through buys and refunds. A token sent straight to the vault is still inside `balanceOf`, and it is not added to `totalAssets()`. Compare `totalAssets()` with `totalSupply()`. The accounted reserve should be at least the supply. `balanceOf` on XAUt0 should be at least `totalAssets()`.

## Dollar vault

Repeat the same steps for the dollar vault.

1. Open `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` and read `totalSupply()` and `totalAssets()`.
2. Open USDT at `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` and read `balanceOf` for the dollar vault address.
3. USDT uses 6 decimals, and the Celo dmfUSD shares use 6 decimals. Compare the raw integers, or divide both by 1,000,000.

`getBackingPerToken()` on either vault returns the accounted reserve per share, scaled by 1,000,000. When supply is zero it returns 1,000,000, which is the bootstrap ratio of one reserve unit per share unit.

## What a mismatch means

If `totalAssets()` is below `totalSupply()`, the accounted reserve does not cover the shares. Screenshot the read, including the vault address you queried, and stop buying that vault until you have compared it with the addresses on this page.

The contract-level description of the same check is in [Celo contracts](../protocol/celo-contracts.md). Buying and redeeming in the app is in [How to use DMF in MiniPay](celo-how-to-use-minipay.md).

<!-- TODO(verify): the task says to compare the reserve token balance with supply. The vault prices off accountedReserves, returned by totalAssets(). A direct transfer stays in balanceOf and is not credited to the price. The steps above ask for both reads. -->
