---
title: Security and Assurance
description: "The DMF verification stack: economic security, test coverage layers, validations, test profiles and the Celo verification record."
audience: both
section: security
order: 1
date: 2026-12-01
---

# Security and Assurance

_Moved from dmfam.org/security on 2026-12-01, so the technical detail lives with the other reference material instead of on the marketing site._

## Multi-Layer Security Verification

dmfUSD has undergone multi-layer security verification. Foundry (Paradigm) unit, fuzz, and handler-based stateful invariant tests, formal verification with the Certora Prover, and static analysis via Slither (Trail of Bits) and Aderyn (Cyfrin). 60 tests (24 unit + 12 economic scenario + 16 fuzz + 8 invariant), zero failures — 104M+ executed contract operations, 10 Certora Prover checks, Slither + Aderyn zero high-severity findings.

Confidence level: High (verified with tools, reproducible)

## Game Theory & Economic Security

4 attack scenarios — all proved economically infeasible

### Bank Run / Mass Redemption

A coordinated group attempts to refund all dmfUSD simultaneously, hoping the contract runs out of USDC.

dmfUSD is fully reserved by design. Every mint deposits USDC into the contract; every refund burns dmfUSD and sends USDC out. There is no fractional reserve, no lending, and no rehypothecation. The contract always holds at least as much USDC as the total dmfUSD supply would require at the current backing ratio.

totalAssets() = USDC.balanceOf(this) ≥ dmfUSD.totalSupply() × getBackingPerToken() / 1e6. Since getBackingPerToken() ≥ 1,000,000 (1 USDC = 1e6 units), the contract always holds enough USDC to redeem every dmfUSD at or above par.

contracts/app/dmftokens/dmfUSD.sol (0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7, source verified on BaseScan, compiler 0.8.30) — function getBackingPerToken() reads live USDC.balanceOf(this) at line 103. function _refundInternal() checks USDC.balanceOf(address(this)) < usdcToUser at line 191 and reverts with InsufficientReserves if there isn't enough.

A bank run is mathematically impossible. The contract is always fully solvent by construction.

Feasibility: Not Feasible — Full-reserve design guarantees solvency at all times

### Fee Extraction / Economic Drain

An attacker repeatedly mints and refunds to extract value from the fee mechanism.

Every mint and refund charges the same 0.25% fee (capped at 20 USDC). The fee is symmetric — what you pay on mint, you pay again on refund. A mint-refund cycle costs 0.5% total. There is no asymmetric advantage to exploit. Additionally, 15 bps of every fee stays in the reserve as excess backing, meaning frequent cycling actually increases the backing ratio over time.

Buy: receive dmfUSD = usdcAmount × (1 − 0.0025). Refund: receive USDC = dmfUSD × (1 − 0.0025). Round trip: USDC_out = USDC_in × (0.9975)² ≈ 0.995 × USDC_in. Net loss ≈ 0.5%. No profitable cycle exists.

contracts/app/dmftokens/dmfUSD.sol — _computeVariableFees() at line 147 applies the same formula for both buy and refund. optimistic_loop: true allows the Certora prover to verify this across all possible amounts.

Round-trip always results in a net loss. No profitable extraction path exists.

Feasibility: Not Feasible — Symmetric fee ensures net loss on every cycle

### Flash Loan / Manipulated Redemption

An attacker flash-loans a large USDC amount, mints dmfUSD, then refunds in the same transaction to profit from manipulation.

dmfUSD pricing is deterministic — 1 USDC always yields the same dmfUSD (minus known fee). There is no oracle, no AMM pool, and no variable pricing that could be manipulated. The mint and refund use the same fee formula applied to the same principal. Flash loaning USDC, minting, and refunding in one transaction loses exactly the round-trip fee (≈0.5%) with no opportunity for profit.

Price per dmfUSD = USDC.balanceOf(this) / totalSupply(). Flash minting USDC → buy → refund directly: buy increases supply and USDC balance proportionally; refund restores both proportionally. The ratio change is bounded by the fee, which is the same in both directions. No divergence to exploit.

contracts/app/dmftokens/dmfUSD.sol — buy() and refundTo() are both nonReentrant (lines 122, 173). There is no external price feed, no AMM interaction, and no variable conversion rate.

Flash loan attacks cannot profit from dmfUSD. The deterministic fee and nonReentrant guards prevent any manipulation.

Feasibility: Not Feasible — Deterministic pricing + no external oracles = no manipulation surface

### Donation Griefing / Backing Ratio Attack

An attacker sends 1 wei of USDC directly to the contract to manipulate getBackingPerToken() rounding.

The contract reads USDC.balanceOf(this) directly. A 1 wei donation (0.000001 USDC) to a contract with 1,000,000 USDC and 1,000,000 dmfUSD supply rounds to zero in Math.mulDiv precision at 6 decimals and does not move the backing ratio. Even large donations only increase the backing ratio, benefiting all holders equally.

getBackingPerToken() = Math.mulDiv(USDC.balanceOf(this), 1e6, totalSupply()). For any donation D, the new ratio = old_ratio + D × 1e6 / supply. The attacker loses D USDC and all holders gain proportionally.

contracts/app/dmftokens/dmfUSD.sol — getBackingPerToken() at lines 100-104 uses Math.mulDiv. Donations are always beneficial to holders, never harmful.

Donations only increase backing for all holders. The attacker bears the full cost with no downside to the protocol.

Feasibility: Not Feasible — Donations always increase backing ratio — beneficial to holders

## Test Coverage Layers

60 tests (24 unit + 12 economic scenario + 16 fuzz + 8 invariant). 104M+ executed operations. Zero failures.

### Layer 1 & 2 — Unit & Fuzz Tests

24 unit + 12 economic scenario & 16 fuzz tests covering buy operations, refunds, fee boundaries, preview consistency, access control, and reentrancy safety. Each fuzz test at 100,000 random inputs.

- Buy Operations: testFuzz_buy_increasesBalance, testFuzz_buy_usdcTransferred, testFuzz_buy_devsMinted, testFuzz_buy_backingIncreases, testFuzz_multipleBuys_Pincreases
- Refunds: testFuzz_refund_returnsUSDC, testFuzz_refundTo_sendsToRecipient, testFuzz_buyRefund_stateConserved, testFuzz_zeroBuy_reverts, testFuzz_zeroRefund_reverts
- Fee Boundaries & Cap: testFuzz_feeUnderCap, testFuzz_feeDevPlusBackingEqualsTotal, testFuzz_previewDepositConsistent, testFuzz_previewRedeemConsistent
- Security & Access Control: testFuzz_reentrancyGuard_safe, testFuzz_setDevFee_onlyOwner

### Layer 3 — Stateful Invariant Tests

8 protocol-level invariants validated across 102.4M handler function calls using the handler-based stateful fuzzing pattern (8 invariants × 100,000 runs × depth 128) with 4 actor functions (buy, refund, refundTo, transfer).

- invariant_totalAssets_matches_balance — totalAssets() reflects live USDC balanceOf(this) — structural invariant
- invariant_solvency — USDC reserves ≥ total supply — users can always redeem at backing ratio
- invariant_maximum_fee_bound — Fee cap never exceeded — 25 bps on USDC value, capped at 20 USDC
- invariant_fee_split_integrity — Dev (10 bps) + backing (15 bps) = 25 bps total fee under cap
- invariant_no_deposit_cap — maxDeposit and maxMint are uncapped
- invariant_P_increases_on_buy — Backing ratio P strictly increases after every buy — core value prop
- invariant_conservation — No USDC leakage — conservation of value across all call sequences
- invariant_callSummary — All 4 handler paths (buy, refund, refundTo, transfer) exercised by fuzzer

### Layer 4 — Economic Scenario Tests

12 economic scenario tests simulating real-world volume patterns — churn rates, fee cap enforcement under bulk volume, worst-case refund scenarios, and high-frequency operations. P verified strictly increasing across all scenarios.

- test_churn_highRate — 99.75% churn — 10K alternating buy/refund pairs, P strictly increases
- test_churn_lowRate — 50% churn — slower but monotonic P growth
- test_churn_growthPath — Bootstrap to $1M volume — 5,376 buys, P progression verified
- test_churn_zeroRefunds — 100% buys, 0% refunds — backing fee accumulates every tx
- test_churn_allRefund — Buy $1M then refund everything — P increases on each refund
- test_churn_worstCase — Alternating buy/sell — 1K pairs, P never decreases
- test_bulk_buyRefund — 100K USDC buy-refund cycle — exact 25 bps fee on each side
- test_bulk_multiUser — 10 users, varying amounts — total supply = sum(balances)
- test_fee_maxScenario — $100K buy — 25 bps exceeds $20 cap, fee verified at exactly $20
- test_fee_bulkMaxScenario — 100 buys of $9K — every fee capped at $20, never more
- test_consecutive_operations — 500 consecutive mixed operations — contract never enters unrecoverable state
- test_highFrequency — 100 rapid sequential buys — all succeed, P monotonic

### Layer 5 — Security: Attack Vectors Tested

- Reentrancy — Proved: buy() and refundTo() — both nonReentrant + CEI pattern
- Fee Cap Overflow — Proved: Foundry invariants + fuzz runs proved fee ≤ 20 USDC across all paths
- Backing Ratio P Monotonic — Proved: P strictly increases after every tx — proved via handler invariants + economic scenarios
- Conservation of Value — Proved: No USDC leakage — handler invariants verify no asset loss across 100K × depth-128 sequences
- Flash Loan — Not Feasible: Deterministic pricing, no AMM, no oracle to manipulate
- Bank Run / Mass Redemption — Not Feasible: Full-reserve — USDC balance ≥ totalSupply at all times
- Donation Griefing — Not Feasible: Donations increase backing ratio — beneficial to all holders
- Owner Escalation — Proved: Ownable2Step — only setDevFeeRecipients, no mint/freeze/blacklist exists
- Rounding / Precision — Proved: Math.mulDiv with 6-decimal precision — 100K fuzz runs, 0 rounding failures

## Security Validations

- Reentrancy Attacks: Protected with nonReentrant modifier across all state-changing flows
- Integer Overflow/Underflow: Solidity 0.8.30 checked arithmetic + explicit Math.mulDiv
- Fee Cap Integrity: 0.25% (25 bps) variable fee capped at 20.00 USDC — proved via fuzz + invariant testing (100K runs each)
- Fee Split Integrity: Dev (10/25) + backing fee (15/25) = total fee — proved via invariant + fuzz tests
- Solvency Invariant: Full-reserve — live USDC.balanceOf(this) ≥ outstanding dmfUSD supply
- Supply Safety: totalSupply == totalMinted − totalBurned — verified across all execution paths
- Access Control: Ownable2Step for admin
- Operations Fee Integrity: Operations recipients receive dmfUSD, never USDC — structural invariant across all paths
- Donation Transparency: Any USDC sent directly to contract is instantly backing — no sweep needed
- Static Analysis: Slither (Trail of Bits) + Aderyn (Cyfrin) — zero high-severity findings
- Formal Verification: Certora Prover — 10 checks (math + system rule sets) verified on the deployed contract
- USDC Decimal Validation: Constructor verifies USDC token has 6 decimals — prevents deployment mismatch

## Test Profiles

Current (foundry.toml): 100K fuzz runs, 100K invariant runs, depth 128 — Production config — 60 tests, 104M+ executed operations. The deployed source is verified on BaseScan (compiler 0.8.30), and the suite is reproducible with forge test.

## Celo verification

The Celo vaults and DmfZap are separate contracts, so they carry their own verification record rather than inheriting the Base results.

Certora on the deployed vault source: 15 rules, all verified, no violation found. Fourteen complete in seconds; price_never_falls_on_refund needs a solver budget of 7200 seconds and completes in 1838. That is a slowness, not a failure. Deleting one guard makes its own rule fail, so a green result is not vacuous.

- Foundry: 190 passed, 0 failed, 3 skipped on forge 1.5.1 (2026-12-10, after PR #14); CI's forge 1.10.1 prints four fewer because it counts five invariant suites once
- Live-fork: 10 tests against the deployed bytecode and real chain state
- Replay: 22 blocks, 86 calls, each re-executed against the state before its block, with the resulting state matched to the chain

Status: self-verified to this standard. Two rounds of an independent AI source review now exist — OpenAI DayBreak (Codex Security) on 2026-12-08 and a retest on 2026-12-10 — and both reports are published verbatim, with DMF's triage of each, in [the Celo review record](celo/README.md). That review is unsigned and no firm has signed a certified audit, so this page says review rather than audit and will keep saying so until a signed report exists.
