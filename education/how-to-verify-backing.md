---
title: "How to Verify Backing"
description: "How to check the backing yourself on Base and on Celo: which two numbers to compare, where to read them, and the one read that differs between the chains."
audience: human
section: education
date: 2026-12-01
---

# How to Verify Backing

Here's the cool part about DMF: you don't have to take anyone's word that a token is backed. You can check it
yourself, right now, on the blockchain. This guide shows you exactly how — first on Base, then on Celo, where one
of the numbers is read differently.

## What We're Checking

Two simple numbers:

1. **Total supply of dmfUSD** — how many tokens exist right now.
2. **USDC balance of the DMF contract** — how much USDC the contract holds.

The rule: the USDC balance must be greater than or equal to the dmfUSD total supply. That's it.

Those numbers move with every buy and refund, so read them live rather than from any page — including this one.
The two reads below take a minute and never go stale.

## Let's Do It Step by Step

### Step 1: Find the Contract Addresses

First, grab the official DMF contract address from a trusted source — the DMF website, this Knowledge Base, or the team's official channels. You'll also need the USDC address on Base.

Here's what you're looking for:
- **DMF Contract**: `0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7` (Base mainnet. The steps below check this contract. The Celo vaults are checked in the [next section](#verifying-the-celo-vaults). [view on BaseScan](https://basescan.org/address/0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7))
- **USDC on Base**: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (Circle's official USDC)

### Step 2: Check How Many dmfUSD Tokens Exist

1. Go to `https://basescan.org` and search for the DMF contract address.
2. Click the **Contract** tab, then **Read Contract**.
3. Find the **`totalSupply()`** function and hit **Query**.
4. Write down the number you see. That's the total dmfUSD in circulation (shown with 6 decimal places, matching USDC).

### Step 3: Check How Much USDC the Contract Holds

1. Go to `https://basescan.org` and search for the USDC contract address.
2. Click **Contract**, then **Read Contract**.
3. Find **`balanceOf(address)`**.
4. Paste in the DMF contract address and hit **Query**.
5. Write that number down. It's the USDC the contract controls (with 6 decimal places).

### Step 4: Compare the Two Numbers

Convert them to readable numbers:

- dmfUSD total supply → divide by 10^6
- USDC balance → divide by 10^6

**The USDC balance should be equal to or greater than the dmfUSD supply.**

### Example

```
dmfUSD total supply: 1,000,000,000 → 1,000 dmfUSD
USDC balance:       1,000,000,000 → 1,000 USDC

Ratio: 1:1 ✓  Fully backed (and will grow over time as fees accumulate).
```

## Verifying the Celo vaults

Celo has two vaults, each backed by its own reserve token, and the comparison is the same idea with one
difference in how you read the reserve.

| Vault | Address | Reserve |
|---|---|---|
| dmfGOLD | `0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf` | XAUt0 `0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff` |
| dmfUSD (Celo) | `0x332df3474c68353cbE1eCa57D5418B34cbBC17F0` | USDT `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` |

On Celoscan or Celo Blockscout, open the vault, then **Read Contract**, and use these two reads:

1. **`totalAssets()`** — the reserve the vault accounts for. This is the number that backs the shares.
2. **`totalSupply()`** — the shares in existence.

Dividing the first by the second gives the same figure `getBackingPerToken()` reports, scaled to six decimals.

**Do not use `balanceOf` for this comparison on Celo.** It is the right read on Base, but not here: a reserve token
sent straight to a Celo vault stays in the token balance and never enters the accounted reserve, so
`balanceOf(vault)` can legitimately sit above `totalAssets()`. Reading it instead of `totalAssets()` overstates
backing. The share price is the ratio of `accountedReserves` to `totalSupply`, and it is not a market feed.

Both Celo reserves and both share tokens report 6 decimals. [Verifying backing on Celo](celo-verifying-backing.md)
is the longer walkthrough, with the explorer links.

## Easier Way: Check the dApp

The quickest check reads the same on-chain values the protocol API exposes:

1. Open the official DMF dApp.
2. Look for the **Reserves** or **Backing** section.
3. You'll see:
   - Current dmfUSD total supply
   - Current USDC reserves
   - Backing ratio
4. Cross-check those numbers on BaseScan if you want to be extra sure.

## For the Technical Crowd: A Script

Want to verify programmatically? Here's a quick snippet using Ethers.js:

```javascript
const provider = new ethers.JsonRpcProvider('https://mainnet.base.org');
const usdc = new ethers.Contract('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', [
  'function balanceOf(address) view returns (uint256)'
], provider);
const dmf = new ethers.Contract(DMF_ADDRESS, [
  'function totalSupply() view returns (uint256)'
], provider);

const supply = await dmf.totalSupply();
const reserves = await usdc.balanceOf(DMF_ADDRESS);
const ratio = supply === 0n ? null : (Number(reserves) / Number(supply)) * 100;
console.log('Backing ratio:', ratio === null ? 'n/a (no supply yet)' : ratio.toFixed(2) + '%');
```

## How Often Should You Check?

As often as you like! The blockchain doesn't sleep. The backing ratio changes whenever either side of it moves —
someone buys or refunds, or, on **Base only**, USDC is sent straight to the contract, which counts as backing with
no mint needed. On Celo a direct transfer does not enter the accounted reserve, which is why the read above uses
`totalAssets()`.

## What If the Ratio Is Off?

If you ever find that the USDC balance is *less* than the dmfUSD total supply, that's a serious problem. Here's what to do:

1. Screenshot everything. Get the transaction hashes.
2. Report it to the DMF community through official channels immediately.
3. Don't mint or buy any more dmfUSD until things are sorted.

**Good news**: DMF has never had a shortfall, and the property is checked continuously in the test suites rather
than trusted — the invariant runs on the Base contract, and the Celo vaults are covered by a formal rule that the
share price never falls on a refund. See [Protocol invariants](../protocol/invariants.md).
