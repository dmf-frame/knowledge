---
title: Deployment Guide
description: Local deployment verification steps for the current dmfUSD documentation and site.
audience: both
section: guides
order: 4
---

# Deployment Guide

This guide covers verifying a deployment that is already live, on either chain. It does not describe how to
deploy, and it never contains keys, RPC secrets or deployment credentials — the checks below need none of them.

## Verify the source on the explorer

```bash
# Base
forge verify-contract $CONTRACT_ADDRESS dmfUSD --chain-id 8453

# Celo (Etherscan-style verifier used by Celoscan)
forge verify-contract $CONTRACT_ADDRESS src/dmfGOLD.sol:dmfGOLD --chain-id 42220 --verifier etherscan \
  --verifier-url https://api.celoscan.io/api
```

A verified contract lets anyone compare the published source with the bytecode the chain runs. On Celo all three
contracts — dmfGOLD, dmfUSD and DmfZap — are published, and the deployed bytecode was compared against a rebuild of
the repository, with constructor immutables masked on both sides.

## Post-deployment reads

The same three reads answer "is this contract what it claims" on both chains: the reserve address, the cap, and the
backing.

```bash
# Celo: which reserve and which cap does each vault report?
cast call $DMFGOLD "asset()(address)"   --rpc-url https://forno.celo.org
cast call $DMFGOLD "feeCap()(uint256)"  --rpc-url https://forno.celo.org   # 5000  = 0.005 XAUt0
cast call $DMFUSD_CELO "asset()(address)"  --rpc-url https://forno.celo.org
cast call $DMFUSD_CELO "feeCap()(uint256)" --rpc-url https://forno.celo.org # 20000000 = 20 USDT

# Backing: totalAssets against totalSupply, never balanceOf
cast call $VAULT "totalAssets()(uint256)" --rpc-url https://forno.celo.org
cast call $VAULT "totalSupply()(uint256)" --rpc-url https://forno.celo.org
```

The reserve constructor rejects a token whose `decimals()` is not 6 (`InvalidTokenDecimals`), so a vault with a cap
of 5,000 has a reserve measured in millionths — not in an 8-decimal unit.

## Post-Deployment Checks

```bash
# Run unit and invariant tests
forge test

# Integration check: buy dmfUSD
cast send $DMF_USD_ADDRESS "buy(uint256)" 1000000     --rpc-url $RPC_URL     --private-key $USER_PRIVATE_KEY

# Check live backing
cast call $DMF_USD_ADDRESS "totalAssets()" --rpc-url $RPC_URL
```

## Production Checklist

- [ ] Contract deployed and its source verified on the explorer (BaseScan, or Celoscan for Celo)
- [ ] Reserve token address verified on that chain, and its `decimals()` reads 6
- [ ] `feeCap()` matches the documented cap for that vault
- [ ] Fee recipient configured, and the commission path understood to mint rather than pay out
- [ ] Direct buy and refund exercised, including one below the dust threshold and one above the cap
- [ ] `totalAssets()` and `totalSupply()` read and compared — not `balanceOf` on Celo
- [ ] Ownership posture documented, including which owner calls exist on that deployment
- [ ] No private keys or secrets committed
