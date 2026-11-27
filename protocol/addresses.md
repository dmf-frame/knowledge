---
title: Deployed Contract Addresses
description: Canonical addresses for the Base dmfUSD deployment and the Celo dmfGOLD, dmfUSD, and DmfZap deployments.
audience: both
section: protocol
order: 1
---

# Deployed Contract Addresses

DMF is deployed on Base mainnet and on Celo mainnet. The two deployments are separate contracts with separate reserves, and a balance does not move between them inside either app. Celo chain settings are in [Celo network configuration](../reference/celo-network-config.md). The Celo contract surface is in [Celo contracts](celo-contracts.md). There is no testnet deployment of the Base dmfUSD contract to interact with.

## Base Mainnet

| Contract | Address | Notes |
|----------|---------|-------|
| **dmfUSD** | `0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7` | Core dmfUSD token contract |
| **USDC (Native)** | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | Circle's USD Coin |

## Celo Mainnet

| Contract | Address | Notes |
|----------|---------|-------|
| **dmfGOLD** | `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` | Gold vault. Reserve is XAUt0. |
| **dmfUSD** | `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` | Dollar vault. Reserve is USDT. Not the Base dmfUSD contract. |
| **DmfZap** | `0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e` | One-transaction buy. Wired to the dmfGOLD vault. |
| **XAUt0** | `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` | Gold reserve. 6 decimals on this chain. |
| **USDT** | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` | Dollar reserve. 6 decimals. |

## Network Details

### Base Mainnet
- **Chain ID**: 8453
- **RPC URL**: `https://mainnet.base.org`
- **Explorer**: `https://basescan.org`

### Celo Mainnet
- **Chain ID**: 42220
- **RPC URL**: `https://forno.celo.org`
- **Explorers**: `https://celoscan.io`, `https://celo.blockscout.com`
