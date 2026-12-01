---
title: "Celo and MiniPay"
description: "What the Celo deployment is: dmfGOLD backed by XAUt0, dmfUSD backed by USDT, the zap, and the MiniPay app."
audience: both
section: overview
date: 2026-11-27
---

# Celo and MiniPay

DMF on Celo is a second deployment. It is not the Base dmfUSD contract, and it does not use that contract's USDC reserve. The two deployments have separate addresses. A balance on one does not move to the other inside either app.

On Base, dmfUSD is backed by USDC. On Celo there are two vaults. dmfGOLD is backed by XAUt0 (tokenised gold). dmfUSD is backed by USDT. Each vault holds its own reserve token in full. One vault's reserve does not back the other.

**DMF is not in MiniPay yet.** The application is pending and DMF does not appear in the MiniPay directory, so there is nothing to open from inside the wallet and dmfam.org shows the Celo route as *Coming soon*. The app is built to run inside MiniPay and is live at [https://app.dmfam.org](https://app.dmfam.org); that is the address to use until the listing is approved. This page records no app version, because it changes every release.

Status of the Celo contracts: self-verified to this standard; independent review in progress. The measured checks are on the [Celo contracts](../protocol/celo-contracts.md) page.

## The two vaults

| Token | Vault | Reserve token |
|---|---|---|
| dmfGOLD | `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` | XAUt0 `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` |
| dmfUSD | `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` | USDT `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` |

A user sends the reserve token to the vault and receives shares. The balance the app shows is that share balance. Redeeming sends shares back and returns the reserve token.

The vault holds the reserve token for every share. There is no algorithmic component, no debt, no lending, no yield strategy, and no third party holding the reserves. The share price is a ratio of the vault's own accounted reserve and its supply. There is no oracle, so there is no market feed to manipulate and no feed that can fail. The owner cannot create shares out of nothing. There is no pause function, so the owner cannot freeze a balance or stop redemptions. There is no liquidation. The deployed bytecode cannot be replaced. Fixing a bug means deploying a new contract. The old one keeps running as deployed.

Both reserve tokens report 6 decimals on Celo mainnet, and both share tokens use 6 decimals. The chain read and the constructor check are in [Celo network configuration](../reference/celo-network-config.md).

## The zap

DmfZap (`0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e`) is a convenience contract. A buy through it is one transaction. On the deployment read for this page, `VAULT()` is the dmfGOLD vault and `RESERVE()` is XAUt0.

The caller states a minimum number of shares. The zap reverts if it cannot deliver that minimum. It keeps nothing. Shares go to the caller. Its value flow is covered by tests, not by formal proof. The [Celo contracts](../protocol/celo-contracts.md) page keeps that distinction.

## MiniPay users

MiniPay is Opera's wallet and mini-app browser. The people using it are on a phone, often new to crypto, and they settle in stable-value balances rather than thinking in chains.

The app has three tabs.

- **Vault.** Buy and redeem.
- **Growth.** The share price over time, and the user's own history rows: what each purchase paid, and what backs it now.
- **Settings.** Account and display options.

## Where to read next

- [How to use DMF in MiniPay](../education/celo-how-to-use-minipay.md)
- [Celo fees](../education/celo-understanding-fees.md)
- [How to verify Celo backing](../education/celo-verifying-backing.md)
- [Celo contracts](../protocol/celo-contracts.md)
- [Celo network configuration](../reference/celo-network-config.md)
