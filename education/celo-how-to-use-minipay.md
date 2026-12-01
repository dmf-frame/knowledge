---
title: "How to Use DMF in MiniPay"
description: "Opening the DMF MiniPay app, buying and redeeming on the Vault tab, and reading the Growth tab."
audience: human
section: education
date: 2026-11-27
---

# How to Use DMF in MiniPay

**DMF is not in MiniPay yet.** The listing is pending, so you will not find DMF in the MiniPay directory, and dmfam.org shows the Celo route as *Coming soon*. This page describes the app as it works once the listing is approved: the DMF MiniPay app is at [https://app.dmfam.org](https://app.dmfam.org), and MiniPay — Opera's wallet, and the browser it uses for small apps — is where it opens.

People using MiniPay are usually on a phone. Many of them are new to crypto. They think in a dollar balance or a gold balance, not in the name of a chain. This page uses the chain name only where you need it to confirm you are looking at the right contracts.

A share is the balance the app shows you. You send a reserve token in, and the vault gives you shares. You send shares back, and the vault returns the reserve token. dmfGOLD shares are a claim on tokenised gold (XAUt0). dmfUSD shares are a claim on USDT. Each vault holds its own reserve. Gold does not back the dollar vault. USDT does not back the gold vault.

This app does not move a balance to the Base deployment, and the Base app does not move a balance here. They are different contracts.

## The three tabs

The app has three tabs: Vault, Growth, and Settings.

### Vault

The Vault tab is where you buy and where you redeem.

To buy, you pay the reserve token for that vault. Gold uses XAUt0. Dollars use USDT. The app then shows the shares you received, as a dmfGOLD balance or a dmfUSD balance.

To redeem, you return shares. The vault sends the reserve token back. Gold comes back as XAUt0. Dollars come back as USDT.

The balance you just bought appears in the app as that dmfGOLD or dmfUSD balance.

If you want to confirm the app is talking to these contracts, the addresses are:

| What | Address |
|------|---------|
| dmfGOLD vault | `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` |
| dmfUSD vault | `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` |
| XAUt0 (gold reserve) | `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` |
| USDT (dollar reserve) | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` |

The chain is Celo mainnet. The chain ID is 42220.

### Growth

The Growth tab shows the share price over time. It also shows your own history. Each row is one purchase: what that purchase paid, and what backs it now.

The price here is the vault's own ratio of reserve to shares. It is not a promise about a future dollar price.

### Settings

Settings holds account and display options.

## The fee, in one pass

A buy and a redeem each take a fee of 0.25%. The fee is capped, so a large trade does not keep paying more. The gold cap is 0.005 XAUt0. The dollar cap is 20 USDT. Worked examples, and the small amounts where the fee rounds away, are in [Celo fees](celo-understanding-fees.md).

## Check the backing yourself

You do not have to take the app's word for what the vault holds. [How to verify Celo backing](celo-verifying-backing.md) walks through the explorer. The same contracts are described for a technical reader in [Celo contracts](../protocol/celo-contracts.md). What this deployment is, next to Base, is in [Celo and MiniPay](../overview/celo-and-minipay.md).
