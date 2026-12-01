---
title: "Development Roadmap"
description: "What is live on Base and on Celo today, what is still pending, and what is under consideration."
audience: both
section: overview
date: 2026-12-01
---

# Development Roadmap

## Where We Are Right Now

DMF is live on two chains.

**Base.** The dmfUSD contract is deployed and immutable, with the source published on BaseScan. You can buy
dmfUSD with USDC, hold and transfer it, and refund to USDC whenever you want.

**Celo.** Three contracts are deployed on chain ID 42220: dmfGOLD backed by XAUt0, a dmfUSD vault backed by
USDT, and DmfZap for one-transaction gold buys. Their source is published on Celoscan and the deployed bytecode
matches a rebuild of the repository. [Celo contracts](../protocol/celo-contracts.md) lists the addresses and what
each contract does.

Right now the work is stability, security, and distribution. The buy and refund paths are live on both chains and
covered by the contract test suites, and the Celo deployment additionally has formal verification and a
transaction replay against live chain state. The track record rests on verifiable code and reproducible tests
rather than on usage volume. Independent review of the Celo deployment is in progress.

**MiniPay is not live yet.** The DMF app is built to run inside MiniPay and is available at app.dmfam.org, but
the listing is still pending: DMF does not appear in the MiniPay directory, and dmfam.org shows the Celo route as
*Coming soon*. Until that changes, app.dmfam.org is the address to use.

## Under Consideration

- **More documentation**: Growing this Knowledge Base with better guides, FAQs, and technical references.
- **Integration guides**: Step-by-step docs for wallets, DEXs, and DeFi protocols that want to support dmfUSD.
- **Analytics dashboard**: A public dashboard showing real-time reserve ratios, supply metrics, and transaction history.
- **Bug bounty program**: A formal security rewards program for anyone who finds vulnerabilities (and reports them responsibly).

## Medium-Term Goals

- **Multi-chain presence**: this is how Celo arrived. The Base contract is frozen and is never bridged or
  wrapped; the Celo deployment is a separate set of contracts at separate addresses, and no balance moves between
  the chains. Any further chain would follow the same rule — a new deployment, not a change to an existing
  contract. No further deployment is committed.
- **Cross-chain access (non-committal)**: dmfUSD itself does not move between chains. Users who need USDC on Base use the external BlockchainBridge service, then buy on Base. No bridge or wrap of this token is planned as a change to the deployed contract.
- **Developer tooling**: SDKs and API endpoints to make it even easier for apps to integrate dmfUSD support.

## Long-Term Vision

- **Core infrastructure**: Making dmfUSD a foundational backed asset for the on-chain economy — a simple, transparent, and reliably backed digital token that anyone can verify.
- **Ecosystem growth**: Supporting third-party apps built on dmfUSD, from payment solutions to savings tools to on-chain financial products.
- **Standards development**: Helping shape industry standards for fully-backed digital assets, including best practices for verification and transparency.

## An Honest Take

DMF's strength is simplicity: transparent USDC backing, immutability, and non-custodial operation. Every decision on the roadmap reflects that philosophy.

No hard timelines — development depends on community interest, funding, and whatever the regulatory landscape throws at us. But pull requests and community contributions? Always welcome.
