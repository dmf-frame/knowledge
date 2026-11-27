---
title: Celo Network Configuration
description: Celo mainnet chain ID 42220, the public RPC, both explorers, and the two reserve tokens.
audience: both
section: reference
order: 4
---

# Celo Network Configuration

Celo mainnet is a separate deployment from Base. Addresses, reserves, and share tokens do not carry from one chain to the other. Base settings stay on [Base network configuration](chain-config.md). Contract roles are on [Celo contracts](../protocol/celo-contracts.md). The address table for both chains is on [Deployed contract addresses](../protocol/addresses.md).

## Celo mainnet

| Parameter | Value |
|-----------|-------|
| **Chain name** | Celo |
| **Chain ID** | 42220 |
| **RPC URL** | `https://forno.celo.org` |
| **Explorer (Celoscan)** | `https://celoscan.io` |
| **Explorer (Blockscout)** | `https://celo.blockscout.com` |

Celoscan and Blockscout both index this chain. There is no second Celo hidden behind the other URL.

## Reserve tokens

| Token | Address | Decimals | Backs |
|-------|---------|----------|-------|
| **XAUt0** | `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` | 6 | dmfGOLD |
| **USDT** | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` | 6 | dmfUSD (Celo) |

<!-- TODO(verify): the task fact sheet says XAUt0 has 8 decimals. On 2026-11-27, decimals() on 0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff via https://forno.celo.org returned 6. USDT at 0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e also returned 6. The vault constructor reverts unless the reserve reports 6. The published gold fee cap of 0.005 XAUt0 equals 5,000 raw units only at 6 decimals, and the live gold feeCap() is 5000. -->

Both share tokens, dmfGOLD and the Celo dmfUSD, also use 6 decimals. Do not assume 18. Do not scale this XAUt0 balance by 10^8.

The vault constructor rejects a reserve whose `decimals()` is not 6 (`InvalidTokenDecimals`). That check is in the deployed bytecode.

## Foundry RPC

```toml
[rpc_endpoints]
celo-mainnet = "https://forno.celo.org"
```

## Pitfalls

Celo and Base are separate deployments. The Base dmfUSD contract (`0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7` on chain ID 8453) is not a Celo vault, and neither Celo vault is the Base token. A balance does not move between them inside the DMF app or inside the DMF MiniPay app.

A block explorer that shows an empty contract for one of the addresses above usually means the wrong chain is selected. Celoscan and Celo Blockscout index chain ID 42220. BaseScan indexes Base. Pasting a Celo address into a Base explorer, or the reverse, is the usual cause of an empty page.
