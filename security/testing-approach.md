---
title: Security Testing Approach
description: Why DMF tests in-house with an exploit-canary corpus instead of hiring external audit firms, and what each layer produced on Base and on Celo.
audience: both
section: security
order: 2
---

# Security Testing Approach

**Date**: 2026-12-01 (last verified)
**Contracts**: dmfUSD on Base (Solidity 0.8.30); dmfGOLD, dmfUSD and DmfZap on Celo (chain ID 42220)

## Why DMF tests in-house (no external audit firms)

DMF does not hire external audit firms. External audits are point-in-time checklists. DMF tests the contract against the known exploit environment — historic patterns, reentrancy families, flash-loan attacks — using a living corpus of how hacks actually happened.

DMF maintains a private exploit-canary database (real tx hashes + re-detection probes) covering historic incidents drawn from DeFiHackLabs, DefiLlama, and SlowMist. Attack patterns run as active probes. No published canary count.

## What was run

| Layer | Tool | Result |
|-------|------|--------|
| Unit + economic tests | Foundry | 36 tests — all pass |
| Fuzz tests | Foundry | 16 tests, 100k runs each — all pass |
| Invariant tests | Foundry | 8 tests, 100k runs at depth 128 (root `foundry.toml`) — all pass |
| Formal verification | Certora Prover | 10 checks (math + system rules) — verified |
| Static analysis | Slither | 0 High, 0 Low, 16 Medium (assessed benign), 6 Informational (2026-08-05) |
| Static analysis | Aderyn | 0 High, 0 Medium, 4 Low (2026-08-05) |
| Celo: Foundry suite | Foundry | 170 passed, 0 failed, 2 skipped of 172 |
| Celo: live-fork suite | Foundry | 10 tests against deployed bytecode and real chain state |
| Celo: transaction replay | Foundry | 22 blocks, 86 calls re-executed; state matched the chain |
| Celo: formal verification | Certora Prover | 15 rules, all verified (slowest completes in 1838 s of a 7200 s budget) |

Base total: 60 tests, zero failures, 104M+ executed contract operations, zero high-severity findings. Celo total: 170
passed, 0 failed, 2 skipped, plus the live-fork suite and the replay.

Two limits are worth stating plainly. The Celo fee cap differs per vault (0.005 XAUt0 for gold, 20 USDT for the
Celo dollar vault), and DmfZap's value-flow properties are covered by tests, the live-fork suite and the replay —
not by formal proof.

## Honest caveats

- The token launched recently — it is NOT years battle-tested. Live history is shorter than the testing corpus, on
  both chains.
- Independent review of the Celo deployment is in progress; until it lands, the Celo record is self-verified to a
  stated standard.
- The exploit-canary database is private (methodology described here; contents not published).
- No smart contract is 100% risk-free. This describes what was done, not a guarantee.

## Related

- [Security Summary (in-house)](./audit-summary.md) — detailed test configuration and results
- [FAQ — Is dmfUSD audited?](../guides/faq.md)
