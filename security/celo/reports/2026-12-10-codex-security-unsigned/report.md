# Security Review: celo-minipay

## Scope

Standard offline security review of all 92 paths resolved by the registered hosted scope inventory.

- Scan mode: scoped_path
- Target kind: git\_revision
- Target ID: target\_sha256\_8623b5fb08de38e5d33b6c08a636373aeba4a3bd8b484f4f70e53bdaf5d085c0
- Revision: bb0316036760a920bef23e8a82bf92831e664571
- Included paths: .github/workflows/ci.yml, DAYBREAK.md, audit/2026-11-28-codex-pr-7-8, audit/2026-11-defence-factory/BRIEF.md, audit/2026-11-defence-factory/EVIDENCE.md, audit/2026-11-defence-factory/slither.txt, audit/2026-12-05-dmf-celo-security-assessment.md, contracts/certora, contracts/foundry.toml, contracts/remappings.txt, contracts/script, contracts/scripts/check-reserve-sites.py, contracts/src, contracts/test
- Excluded paths: none
- Artifacts reviewed: All 92 non-ignored scoped repository paths in the hosted scope inventory, Inherited root SECURITY.md, Production contracts, deployment scripts, tests, formal artifacts, CI, and retained audit evidence

Limitations and exclusions:
- Current on-chain state was not independently queried; dated repository evidence says the named vaults have a 1,000-share dead tail and the named zap is router-only and owner-renounced.
- The current MiniPay application transaction builder is outside the authorized inventory, so use of meaningful minShares protection could not be verified.
- Third-party reserve-token issuer powers and external DEX/aggregator internals are explicitly excluded by SECURITY.md.
- Excluded Third-party reserve-token issuer behavior: Excluded from review
- Excluded External DEX/aggregator internal behavior: Excluded from review
- Excluded Third-party reserve-token issuer behavior: Excluded from review
- Excluded External DEX/aggregator internal behavior: Excluded from review

### Scan Summary

| Field | Value |
| --- | --- |
| Scan outcome | completed |
| Reportable findings | 3 |
| Severity mix | high: 1, medium: 1, low: 1 |
| Confidence mix | high: 3 |
| Validation mode | Independent baseline audit, focused source-to-sink investigation, and independent candidate validation under the supplied severity rubric. |

Canonical artifacts: `scan-manifest.json` and `findings.json`. This report is a deterministic projection of those files.

## Threat Model

The scoped product is a pair of immutable Celo reserve-backed ERC-20 share vaults plus an optional DmfZap. Any address can call vault buy, burn, refund, and zap mint paths. dmfGOLD prices mint and refund operations from tracked accountedReserves and totalSupply (contracts/src/dmfGOLD.sol:153-349); DmfZap pulls caller tokens, grants a single-call allowance to an owner-curated venue, measures reserve-token arrival, deposits that reserve into the vault, and forwards minted shares (contracts/src/DmfZap.sol:138-199). Deployment scripts and DeployGuards are intended to require a permanent dead-address seed before exposing a mainnet buy path and to separate owner and commission keys (contracts/src/DeployGuards.sol:41-116).

### Assets

- Reserve tokens held by each vault and the invariant that accountedReserves remains covered by actual reserve balances (contracts/src/dmfGOLD.sol:69-78,237-260,288-317).
- User share ownership and fair conversion between reserve assets and shares across buy, burn, and refund operations (contracts/src/dmfGOLD.sol:153-207,288-367).
- Caller tokens temporarily held by DmfZap and any tokens previously donated to the zap (contracts/src/DmfZap.sol:138-199).
- The zap owner authority to curate venueAllowed and deployment authority/configuration for vault, owner, commission recipient, reserve, fee cap, and seed (contracts/src/DmfZap.sol:62-135; contracts/src/DeployGuards.sol:41-116).

### Trust Boundaries

- An ordinary external address controls reserveAmount, tokenAmount, refund recipient, zap tokenIn/amount/minimums/venue/swapData, and transaction ordering; nonReentrant guards, exact balance deltas, ownership of burned shares, slippage floors, and reserve accounting are expected to constrain that input (contracts/src/dmfGOLD.sol:161-317; contracts/src/DmfZap.sol:147-215).
- The vault trusts its immutable six-decimal RESERVE contract to implement ERC-20 behavior; SECURITY.md excludes third-party issuer powers, while source rejects short incoming credit and checks real balance before payout (contracts/src/dmfGOLD.sol:113-132,237-247,304-317).
- The zap owner can add or remove venues. Untrusted callers may supply arbitrary calldata only to a currently allowed venue; the contract temporarily approves exactly amountIn and clears that allowance after the call (contracts/src/DmfZap.sol:100-115,163-173).
- Deployment operators choose mainnet addresses and whether to expose the buy path. DeployGuards is expected to reject missing venues, non-contract venues, unseeded vaults, and accidental owner/dev key reuse (contracts/src/DeployGuards.sol:41-116).

### Attacker Capabilities

- An unauthenticated ordinary address can be the first vault buyer, transfer or burn its own shares, refund to an arbitrary recipient, donate tokens directly to contracts, reorder transactions, and call zapAndMint with arbitrary calldata for an allowlisted venue.
- An ordinary address cannot call onlyOwner setters without the owner key, burn another holder's shares, sweep arbitrary vault balances, change immutable reserve/vault addresses, or add a zap venue.
- A compromised or malicious zap owner can curate dangerous venues; that is a distinct privileged prerequisite and must not be attributed to an ordinary caller.
- Potential gains include unfair shares or reserve extraction from later depositors, consumption of another party's zap-held donation, or disruption of routed buys if an expected control is absent.

### Security Objectives

- Backing per share must not decrease through supported state transitions, accounted reserve must never exceed real reserve held, and redemption must not pay more than the caller's gross claim or vault balance.
- Zero/low-supply initialization and subsequent burn/refund transitions must not let an early user manipulate the exchange rate to capture value from a later buyer.
- DmfZap must spend only the current caller's tokens, call only curated venues, limit and revoke venue allowances, credit only reserve that arrived during the call, enforce both reserve and share minimums, and never transfer prior donations to the current caller.
- Mainnet launchers must refuse to expose an unseeded vault or an unusable zap, and should keep commission-bearing and owner authority keys distinct unless explicitly overridden.

### Assumptions

- The review is limited to the registered 92-file inventory; supporting policy is repository-root SECURITY.md.
- OpenZeppelin imports and external token/router implementations are supporting dependencies, not independently in scope. Source-backed consequences of their documented interfaces remain reviewable.
- Deployment-specific claims require evidence. Source-level public-contract vulnerabilities remain relevant even if named historical deployments are documented as seeded or owner-renounced.
- Formal specs, tests, and retained audit documents are counterevidence and intent records, not proof that current source enforces a property unless their assertions match the production path.

## Findings

| Finding | Severity | Confidence | Detailed write-up |
| --- | --- | --- | --- |
| [First buyer can capture nearly half of a later deposit in an unseeded vault](#finding-1) | high | high | inline below |
| [Zap caller can redeem prior donated LP through an allowlisted multi-role venue](#finding-2) | medium | high | inline below |
| [Separate vault seeding lets a public buyer block launch initialization](#finding-3) | low | high | inline below |

### Confidence Scale

| Label | Meaning |
| --- | --- |
| high | Direct evidence supports the finding with no material unresolved blocker. |
| medium | Evidence supports a plausible issue, but material runtime or reachability proof remains. |
| low | Evidence is incomplete and the item is retained only for explicit follow-up. |

<a id="finding-1"></a>

### [1] First buyer can capture nearly half of a later deposit in an unseeded vault

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Production source establishes the complete public buy-to-refund path and integer transformations, while the checked-in real-contract test records exact attacker spend, victim shares, payout, profit, and the seeded counterexample. |
| Category | economic initialization and share-price manipulation |
| CWE | CWE-682 |
| Affected lines | contracts/src/dmfGOLD.sol:113-132, contracts/src/dmfGOLD.sol:161-164, contracts/src/dmfGOLD.sol:185-191, contracts/src/dmfGOLD.sol:213-235, contracts/src/dmfGOLD.sol:294-316, contracts/test/UnseededVaultCapture.t.sol:121-145 |

#### Summary

An ordinary reserve holder can become the dominant shareholder of a fresh unseeded vault, repeatedly buy and burn back to 400 shares, and then refund against a later buyer's floor-rounded deposit. The checked-in witness records 97,361 reserve atoms of attacker profit and 97,629 atoms of victim loss—about 47.7% of the victim's 204,724-atom deposit.

#### Root Cause

The vault leaves its permanent-supply invariant to a later deployment operation. A fee-free first buy makes the bootstrap gap zero; public burns then concentrate backing into 400 surviving shares. Floor-rounded later buys leave reserve value with those shares, and public refund realizes it.

**Vault constructor creates no permanent supply floor** — `contracts/src/dmfGOLD.sol:113-132`

Construction validates configuration but neither creates a permanent dead tail nor locks public buys pending seeding.

```solidity
constructor(
    string memory name_,
    string memory symbol_,
    address initialOwner,
    address _devFeeRecipient,
    address _reserve,
    uint256 _feeCap
) ERC20(name_, symbol_) ERC20Permit(name_) Ownable() {
    if (initialOwner == address(0)) revert InvalidAddress();
    if (_devFeeRecipient == address(0)) revert InvalidAddress();
    if (_reserve == address(0)) revert InvalidAddress();
    if (_feeCap == 0) revert InvalidAmount();

    devFeeRecipient = _devFeeRecipient;
    RESERVE = IERC20(_reserve);
    feeCap = _feeCap;
    if (IERC20Metadata(_reserve).decimals() != 6) revert InvalidTokenDecimals();

    _transferOwnership(initialOwner);
}
```

**Any address may enter the buy path** — `contracts/src/dmfGOLD.sol:161-164`

There is no owner, seeding, or initialization gate between an ordinary reserve holder and `_buyInternal`.

```solidity
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Integer fee calculation is zero below 400 atoms** — `contracts/src/dmfGOLD.sol:265-275`

With constants 25 and 10,000, a 399-atom principal produces zero total fee and zero developer commission.

```solidity
function _computeVariableFees(uint256 principal)
    private
    view
    returns (uint256 devCommissionReserve, uint256 backingFeeReserve)
{
    uint256 totalFee = Math.mulDiv(principal, TOTAL_FEE_BPS, BPS_DIVISOR);
    if (totalFee > feeCap) totalFee = feeCap;

    devCommissionReserve = Math.mulDiv(totalFee, DEV_FEE_BPS, TOTAL_FEE_BPS);
    backingFeeReserve = totalFee - devCommissionReserve;
}
```

**Fee-free bootstrap produces no dead shares** — `contracts/src/dmfGOLD.sol:213-235`

For the zero-fee first buy, user shares equal the deposit and developer shares are zero, so `deadShares` remains zero.

```solidity
uint256 reservesBefore = accountedReserves;
uint256 supplyBefore = totalSupply();
(uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(reserveTotal);
uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
uint256 userNetAssets = reserveTotal - totalFeeReserve;

tokensToMint = _convertAssetsToShares(userNetAssets, reservesBefore, supplyBefore);
uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);
if (tokensToMint == 0) revert InvalidAmount();

uint256 deadShares;
if (supplyBefore == 0) {
    uint256 reservesAfter = reservesBefore + reserveTotal;
    uint256 supplyAfter = tokensToMint + devCommissionShares;
    if (reservesAfter > supplyAfter) deadShares = reservesAfter - supplyAfter;
}
```

**Burn permits a 400-share remainder while retaining backing** — `contracts/src/dmfGOLD.sol:185-191`

The guard permits exactly 400 shares to survive. Reserve accounting is unchanged, so every burned share concentrates backing into the survivors.

```solidity
function burn(uint256 amount) external {
    if (amount == 0) revert InvalidAmount();
    uint256 supplyLeft = totalSupply() - amount;
    if (supplyLeft < MIN_SUPPLY_AFTER_BURN) revert BurnLeavesTooFewShares();
    _burn(msg.sender, amount);
    totalBurned += amount;
    emit Burn(msg.sender, amount);
}
```

**Later buys round shares down** — `contracts/src/dmfGOLD.sol:335-342`

Once backing per share is inflated, floor division can issue very few shares and retain the victim's remainder for existing holders.

```solidity
function _convertAssetsToShares(uint256 assets, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (assets == 0) return 0;
    if (supply == 0) return assets;
    if (reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(assets, supply, reserves);
}
```

**Refund realizes the victim-enriched backing** — `contracts/src/dmfGOLD.sol:294-316`

The attacker's surviving shares are valued after the victim deposit increased backing, and the resulting reserve amount is transferred to the attacker.

```solidity
uint256 reservesBefore = accountedReserves;
uint256 supplyBefore = totalSupply();
uint256 grossAssets = _convertSharesToAssets(tokenAmount, reservesBefore, supplyBefore);
if (grossAssets == 0) revert InvalidAmount();

(uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(grossAssets);
uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
reserveToUser = grossAssets - totalFeeReserve;
uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);

if (reservesBefore < reserveToUser) revert InsufficientReserves();
if (RESERVE.balanceOf(address(this)) < reserveToUser) revert InsufficientReserves();

_burn(payer, tokenAmount);
accountedReserves = reservesBefore - reserveToUser;
totalBurned += tokenAmount;

_mintDevCommissionShares(devCommissionShares);

emit Refund(payer, recipient, tokenAmount, reserveToUser, devCommissionShares, backingFeeReserve);
RESERVE.safeTransfer(recipient, reserveToUser);
```

**Minimum-share protection is optional** — `contracts/src/dmfGOLD.sol:199-207`

A correct floor protects that caller, but plain `buy` has no floor and a caller may accept the manipulated one-share result.

```solidity
function buyWithMinShares(uint256 reserveAmount, uint256 minShares)
    external
    nonReentrant
    returns (uint256 tokensMinted)
{
    if (reserveAmount == 0) revert InvalidAmount();
    tokensMinted = _buyInternal(msg.sender, reserveAmount);
    if (tokensMinted < minShares) revert InsufficientShares();
}
```

**Zap launch guard requires a deployment seed** — `contracts/src/DeployGuards.sol:89-94`

This protects launchers that invoke it, but the vault constructor and direct-buy path do not enforce it.

```solidity
function requireSeeded(address vaultAddress) internal view {
    require(
        IERC20(vaultAddress).balanceOf(DEAD) >= MIN_DEAD_TAIL,
        "VAULT is not seeded: dead-address tail below MIN_DEAD_TAIL; seed it before any buy path"
    );
}
```

#### Validation

The public constructor/buy boundary, zero-fee bootstrap, missing dead tail, allowed 400-share concentration, victim-side floor division, and reserve payout are all source-reachable. The burn floor and optional minimum-share function do not block the plain-buy path; an irreversible permanent seed does.

Validation method: Static offline source trace; checked-in test and disposition evidence reviewed but not executed.

**Vault constructor creates no permanent supply floor** — `contracts/src/dmfGOLD.sol:113-132`

Construction validates configuration but neither creates a permanent dead tail nor locks public buys pending seeding.

```solidity
constructor(
    string memory name_,
    string memory symbol_,
    address initialOwner,
    address _devFeeRecipient,
    address _reserve,
    uint256 _feeCap
) ERC20(name_, symbol_) ERC20Permit(name_) Ownable() {
    if (initialOwner == address(0)) revert InvalidAddress();
    if (_devFeeRecipient == address(0)) revert InvalidAddress();
    if (_reserve == address(0)) revert InvalidAddress();
    if (_feeCap == 0) revert InvalidAmount();

    devFeeRecipient = _devFeeRecipient;
    RESERVE = IERC20(_reserve);
    feeCap = _feeCap;
    if (IERC20Metadata(_reserve).decimals() != 6) revert InvalidTokenDecimals();

    _transferOwnership(initialOwner);
}
```

**Any address may enter the buy path** — `contracts/src/dmfGOLD.sol:161-164`

There is no owner, seeding, or initialization gate between an ordinary reserve holder and `_buyInternal`.

```solidity
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Integer fee calculation is zero below 400 atoms** — `contracts/src/dmfGOLD.sol:265-275`

With constants 25 and 10,000, a 399-atom principal produces zero total fee and zero developer commission.

```solidity
function _computeVariableFees(uint256 principal)
    private
    view
    returns (uint256 devCommissionReserve, uint256 backingFeeReserve)
{
    uint256 totalFee = Math.mulDiv(principal, TOTAL_FEE_BPS, BPS_DIVISOR);
    if (totalFee > feeCap) totalFee = feeCap;

    devCommissionReserve = Math.mulDiv(totalFee, DEV_FEE_BPS, TOTAL_FEE_BPS);
    backingFeeReserve = totalFee - devCommissionReserve;
}
```

**Fee-free bootstrap produces no dead shares** — `contracts/src/dmfGOLD.sol:213-235`

For the zero-fee first buy, user shares equal the deposit and developer shares are zero, so `deadShares` remains zero.

```solidity
uint256 reservesBefore = accountedReserves;
uint256 supplyBefore = totalSupply();
(uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(reserveTotal);
uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
uint256 userNetAssets = reserveTotal - totalFeeReserve;

tokensToMint = _convertAssetsToShares(userNetAssets, reservesBefore, supplyBefore);
uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);
if (tokensToMint == 0) revert InvalidAmount();

uint256 deadShares;
if (supplyBefore == 0) {
    uint256 reservesAfter = reservesBefore + reserveTotal;
    uint256 supplyAfter = tokensToMint + devCommissionShares;
    if (reservesAfter > supplyAfter) deadShares = reservesAfter - supplyAfter;
}
```

**Burn permits a 400-share remainder while retaining backing** — `contracts/src/dmfGOLD.sol:185-191`

The guard permits exactly 400 shares to survive. Reserve accounting is unchanged, so every burned share concentrates backing into the survivors.

```solidity
function burn(uint256 amount) external {
    if (amount == 0) revert InvalidAmount();
    uint256 supplyLeft = totalSupply() - amount;
    if (supplyLeft < MIN_SUPPLY_AFTER_BURN) revert BurnLeavesTooFewShares();
    _burn(msg.sender, amount);
    totalBurned += amount;
    emit Burn(msg.sender, amount);
}
```

**Later buys round shares down** — `contracts/src/dmfGOLD.sol:335-342`

Once backing per share is inflated, floor division can issue very few shares and retain the victim's remainder for existing holders.

```solidity
function _convertAssetsToShares(uint256 assets, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (assets == 0) return 0;
    if (supply == 0) return assets;
    if (reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(assets, supply, reserves);
}
```

**Refund realizes the victim-enriched backing** — `contracts/src/dmfGOLD.sol:294-316`

The attacker's surviving shares are valued after the victim deposit increased backing, and the resulting reserve amount is transferred to the attacker.

```solidity
uint256 reservesBefore = accountedReserves;
uint256 supplyBefore = totalSupply();
uint256 grossAssets = _convertSharesToAssets(tokenAmount, reservesBefore, supplyBefore);
if (grossAssets == 0) revert InvalidAmount();

(uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(grossAssets);
uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
reserveToUser = grossAssets - totalFeeReserve;
uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);

if (reservesBefore < reserveToUser) revert InsufficientReserves();
if (RESERVE.balanceOf(address(this)) < reserveToUser) revert InsufficientReserves();

_burn(payer, tokenAmount);
accountedReserves = reservesBefore - reserveToUser;
totalBurned += tokenAmount;

_mintDevCommissionShares(devCommissionShares);

emit Refund(payer, recipient, tokenAmount, reserveToUser, devCommissionShares, backingFeeReserve);
RESERVE.safeTransfer(recipient, reserveToUser);
```

**Repository test records attack profit and seeded control** — `contracts/test/UnseededVaultCapture.t.sol:121-145`

The checked-in test specifies exact unseeded profit and shows that the intended 1,000-share seeded shape defeats the same sequence.

```solidity
function test_unseededVault_reproducesTheReport() public {
    vault = _newVault(5_000);
    uint256 spent = _attack(vault);
    uint256 shares = _victimShares(vault);
    uint256 out = _attackerRefund(vault);

    assertEq(spent, 40_842_793, "spent");
    assertEq(shares, 1, "the victim is minted one share");
    assertEq(out, 40_940_154, "refund");
    assertEq(int256(out) - int256(spent), 97_361, "attacker profit");
}

function test_seededVault_theSequenceLosesMoney() public {
    vault = _newVault(5_000);
    _seedTheTail(vault);
    uint256 spent = _attack(vault);
    _victimShares(vault);
    uint256 out = _attackerRefund(vault);

    assertEq(spent, 40_842_793, "spent is the same");
    assertEq(out, 11_541_699, "the seeded refund");
    assertLt(out, spent, "the seeded vault must not pay the attacker");
}
```

Assertions:
- A 399-atom first buy can leave the first buyer with all 399 shares and no permanent tail.
- Burning to exactly 400 total shares is permitted and removes no reserve.
- A later floor-rounded buy increases backing that the surviving attacker shares can redeem.

Counterevidence and remaining uncertainty:
- The checked-in seeded control makes the same sequence a large attacker loss.
- Current zap launchers require a 1,000-share dead tail, but direct vault buys remain public.

Limitations:
- No code was executed during validation.
- Dated repository evidence, not a fresh chain query, establishes the named deployments' 1,000-share tails.

#### Dataflow

`buy(<400)` -\> zero fee -\> no dead tail -\> repeated `buy`/`burn` -\> inflated backing per share -\> victim `buy` floors shares -\> attacker `refund` transfers captured reserve

- **Source:** Attacker-controlled reserve amounts and transaction ordering; a later user's plain `buy` or insufficient `minShares`.

- **Sink:** `RESERVE.safeTransfer(recipient, reserveToUser)` in `_refundInternal`.

- **Outcome:** The attacker receives part of the later buyer's deposit through the increased reserve value of the surviving shares.

**Repository test records attack profit and seeded control** — `contracts/test/UnseededVaultCapture.t.sol:121-145`

The checked-in test specifies exact unseeded profit and shows that the intended 1,000-share seeded shape defeats the same sequence.

```solidity
function test_unseededVault_reproducesTheReport() public {
    vault = _newVault(5_000);
    uint256 spent = _attack(vault);
    uint256 shares = _victimShares(vault);
    uint256 out = _attackerRefund(vault);

    assertEq(spent, 40_842_793, "spent");
    assertEq(shares, 1, "the victim is minted one share");
    assertEq(out, 40_940_154, "refund");
    assertEq(int256(out) - int256(spent), 97_361, "attacker profit");
}

function test_seededVault_theSequenceLosesMoney() public {
    vault = _newVault(5_000);
    _seedTheTail(vault);
    uint256 spent = _attack(vault);
    _victimShares(vault);
    uint256 out = _attackerRefund(vault);

    assertEq(spent, 40_842_793, "spent is the same");
    assertEq(out, 11_541_699, "the seeded refund");
    assertLt(out, spent, "the seeded vault must not pay the attacker");
}
```

**Zap launch guard requires a deployment seed** — `contracts/src/DeployGuards.sol:89-94`

This protects launchers that invoke it, but the vault constructor and direct-buy path do not enforce it.

```solidity
function requireSeeded(address vaultAddress) internal view {
    require(
        IERC20(vaultAddress).balanceOf(DEAD) >= MIN_DEAD_TAIL,
        "VAULT is not seeded: dead-address tail below MIN_DEAD_TAIL; seed it before any buy path"
    );
}
```

**Any address may enter the buy path** — `contracts/src/dmfGOLD.sol:161-164`

There is no owner, seeding, or initialization gate between an ordinary reserve holder and `_buyInternal`.

```solidity
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Integer fee calculation is zero below 400 atoms** — `contracts/src/dmfGOLD.sol:265-275`

With constants 25 and 10,000, a 399-atom principal produces zero total fee and zero developer commission.

```solidity
function _computeVariableFees(uint256 principal)
    private
    view
    returns (uint256 devCommissionReserve, uint256 backingFeeReserve)
{
    uint256 totalFee = Math.mulDiv(principal, TOTAL_FEE_BPS, BPS_DIVISOR);
    if (totalFee > feeCap) totalFee = feeCap;

    devCommissionReserve = Math.mulDiv(totalFee, DEV_FEE_BPS, TOTAL_FEE_BPS);
    backingFeeReserve = totalFee - devCommissionReserve;
}
```

**Fee-free bootstrap produces no dead shares** — `contracts/src/dmfGOLD.sol:213-235`

For the zero-fee first buy, user shares equal the deposit and developer shares are zero, so `deadShares` remains zero.

```solidity
uint256 reservesBefore = accountedReserves;
uint256 supplyBefore = totalSupply();
(uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(reserveTotal);
uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
uint256 userNetAssets = reserveTotal - totalFeeReserve;

tokensToMint = _convertAssetsToShares(userNetAssets, reservesBefore, supplyBefore);
uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);
if (tokensToMint == 0) revert InvalidAmount();

uint256 deadShares;
if (supplyBefore == 0) {
    uint256 reservesAfter = reservesBefore + reserveTotal;
    uint256 supplyAfter = tokensToMint + devCommissionShares;
    if (reservesAfter > supplyAfter) deadShares = reservesAfter - supplyAfter;
}
```

**Burn permits a 400-share remainder while retaining backing** — `contracts/src/dmfGOLD.sol:185-191`

The guard permits exactly 400 shares to survive. Reserve accounting is unchanged, so every burned share concentrates backing into the survivors.

```solidity
function burn(uint256 amount) external {
    if (amount == 0) revert InvalidAmount();
    uint256 supplyLeft = totalSupply() - amount;
    if (supplyLeft < MIN_SUPPLY_AFTER_BURN) revert BurnLeavesTooFewShares();
    _burn(msg.sender, amount);
    totalBurned += amount;
    emit Burn(msg.sender, amount);
}
```

**Later buys round shares down** — `contracts/src/dmfGOLD.sol:335-342`

Once backing per share is inflated, floor division can issue very few shares and retain the victim's remainder for existing holders.

```solidity
function _convertAssetsToShares(uint256 assets, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (assets == 0) return 0;
    if (supply == 0) return assets;
    if (reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(assets, supply, reserves);
}
```

**Refund realizes the victim-enriched backing** — `contracts/src/dmfGOLD.sol:294-316`

The attacker's surviving shares are valued after the victim deposit increased backing, and the resulting reserve amount is transferred to the attacker.

```solidity
uint256 reservesBefore = accountedReserves;
uint256 supplyBefore = totalSupply();
uint256 grossAssets = _convertSharesToAssets(tokenAmount, reservesBefore, supplyBefore);
if (grossAssets == 0) revert InvalidAmount();

(uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(grossAssets);
uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
reserveToUser = grossAssets - totalFeeReserve;
uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);

if (reservesBefore < reserveToUser) revert InsufficientReserves();
if (RESERVE.balanceOf(address(this)) < reserveToUser) revert InsufficientReserves();

_burn(payer, tokenAmount);
accountedReserves = reservesBefore - reserveToUser;
totalBurned += tokenAmount;

_mintDevCommissionShares(devCommissionShares);

emit Refund(payer, recipient, tokenAmount, reserveToUser, devCommissionShares, backingFeeReserve);
RESERVE.safeTransfer(recipient, reserveToUser);
```

#### Reachability

Permissionless on any unseeded instance because direct vault buys are public; blocked on a specifically established permanently seeded instance.

- **Attacker:** Ordinary unauthenticated reserve holder.

- **Entry point:** `dmfGOLD.buy`, followed by `burn` and `refund`.

- **Outcome:** Substantial unauthorized capture of a later buyer's reserve deposit.

Preconditions:
- No irreversible permanent tail
- Attacker capital for the ratchet
- Later unprotected buy

Limitations:
- The named live vaults are documented as seeded.
- Exact economics vary with fee cap and scale.

#### Severity

**High** — An ordinary external address needs no privileged role and can obtain substantial unauthorized reserve value from a later depositor. The path needs an unseeded instance, significant temporary capital, and a later unprotected buy; it does not permit arbitrary draining.

For a specific immutable deployment, reject deployment reachability if an irreversible permanent tail of at least 1,000 shares is established before every public buy; no Critical rating is supported because exploitation still needs an unseeded instance, attacker capital, and a later buyer.

Impact assessment:
- **Level:** high
- **Why:** The checked-in sequence captures about 47.7% of a later deposit.

Likelihood assessment:
- **Level:** medium
- **Why:** Exploitation is straightforward once an unseeded instance exists, but needs capital, ordering, and a later unprotected buyer.

#### Remediation

Enforce a permanent minimum supply on-chain at construction or initialization—such as constructor-funded dead shares or virtual shares—and do not expose `buy` until that invariant is irreversible. Keep execution-floor buys for user slippage protection, but do not rely on them as the bootstrap defense.

Tests:
- Deploy each vault type and prove an ordinary address cannot buy before the permanent tail exists.
- Replay the eight-step sequence and assert attacker refunds never exceed attacker deposits.
- Test first deposits from 1 through 399 atoms and assert a non-removable dilution floor exists.
- Assert all buy, burn, refund, and full-exit paths preserve the permanent floor.

Preventive controls:
- Make seeding atomic with deployment or part of the constructor.
- Retain `DeployGuards.requireSeeded` on every launcher and release gate.
- Use `buyWithMinShares` with a fresh quote in every user-facing integration.
- Monitor the dead-address balance and reject configuration below the required permanent tail.

<a id="finding-2"></a>

### [2] Zap caller can redeem prior donated LP through an allowlisted multi-role venue

| Field | Value |
| --- | --- |
| Severity | medium |
| Confidence | high |
| Confidence rationale | Production source establishes the low-level call authority, baseline-consuming accounting, reserve-to-share forwarding, and missing role restriction; the checked-in pool and exploit probe demonstrate the complete one-atom path. |
| Category | confused-deputy external call authority and token custody |
| CWE | CWE-441 |
| Affected lines | contracts/src/DmfZap.sol:100-115, contracts/src/DmfZap.sol:147-196, contracts/src/TestGoldPool.sol:113-130, audit/2026-11-28-codex-pr-7-8/probes/CodexFindingsProbe.t.sol:187-209 |

#### Summary

After the owner allowlists a contract that is both an input token and venue, any caller with one token atom can make that venue consume the zap's entire prior donated balance. The reserve-side proceeds are deposited into the vault and the resulting shares are sent to the caller; the other venue output remains stranded.

#### Root Cause

The allowlist excludes several sensitive addresses but not the per-call equality `venue == tokenIn`. The raw venue call executes as the zap, so a token/venue can burn the zap's prior balance without allowance, while refund accounting accepts a post-call balance below the recorded baseline.

**Allowlist permits a venue that also serves as tokenIn** — `contracts/src/DmfZap.sol:100-115`

The address checks do not prevent an allowed contract from later being selected as both `venue` and `tokenIn`.

```solidity
function setVenue(address venue, bool allowed) external onlyOwner {
    if (
        allowed
            && (venue == address(0)
                || venue == address(RESERVE)
                || venue == address(this)
                || venue == address(VAULT))
    ) {
        revert InvalidVenue();
    }
    venueAllowed[venue] = allowed;
    emit VenueSet(venue, allowed);
}
```

**Only the caller's new atom requires allowance** — `contracts/src/DmfZap.sol:210-215`

The caller needs allowance only for `amountIn`; the donated baseline is already owned by the zap and is exposed to authority derived from the raw call.

```solidity
function _pullExact(IERC20 input, address from, uint256 amount) private {
    uint256 heldBefore = input.balanceOf(address(this));
    input.safeTransferFrom(from, address(this), amount);
    uint256 received = input.balanceOf(address(this)) - heldBefore;
    if (received < amount) revert InputShortfall(amount, received);
}
```

**Caller selects token, venue, calldata, and floors** — `contracts/src/DmfZap.sol:147-173`

An ordinary caller can choose the allowed multi-role contract for both parameters and provide arbitrary calldata. The call runs with the zap as `msg.sender`, and all reserve output is credited by balance delta.

```solidity
function zapAndMint(
    address tokenIn,
    uint256 amountIn,
    uint256 minReserveOut,
    address venue,
    bytes calldata swapData,
    uint256 minShares
) external nonReentrant returns (uint256 shares, uint256 reserveUsed) {
    if (amountIn == 0) revert InvalidAmount();
    IERC20 input = IERC20(tokenIn);
    uint256 inputBefore = input.balanceOf(address(this));
    _pullExact(input, msg.sender, amountIn);

    uint256 reserveBefore = RESERVE.balanceOf(address(this));

    if (tokenIn == address(RESERVE)) {
        reserveUsed = amountIn;
    } else {
        if (venue == address(0)) revert InvalidVenue();
        if (!venueAllowed[venue]) revert VenueNotAllowed();
        input.forceApprove(venue, amountIn);
        (bool ok, bytes memory reason) = venue.call(swapData);
        input.forceApprove(venue, 0);
        if (!ok) _bubble(reason, SwapFailed.selector);
        reserveUsed = RESERVE.balanceOf(address(this)) - reserveBefore;
    }
}
```

**Venue burns the zap's LP balance without allowance** — `contracts/src/TestGoldPool.sol:113-130`

Because the zap called the venue, `msg.sender` is the zap. The pool burns the zap's LP directly and sends both underlying tokens back; no LP allowance is used.

```solidity
function removeLiquidity(uint256 liquidity, uint256 min0, uint256 min1)
    external
    nonReentrant
    returns (uint256 amount0, uint256 amount1)
{
    if (liquidity == 0) revert InvalidAmount();
    uint256 supply = totalSupply();

    amount0 = (liquidity * reserve0) / supply;
    amount1 = (liquidity * reserve1) / supply;
    if (amount0 < min0 || amount1 < min1) revert InsufficientOutput();

    _burn(msg.sender, liquidity);
    TOKEN0.safeTransfer(msg.sender, amount0);
    TOKEN1.safeTransfer(msg.sender, amount1);
    _sync();

    emit Burn(msg.sender, amount0, amount1, liquidity);
}
```

**Reserve output becomes caller shares and prior input loss is accepted** — `contracts/src/DmfZap.sol:175-196`

Reserve obtained from the donation is deposited and all new shares go to the caller. If the venue consumes the baseline, `consumed` exceeds `amountIn` and `unused` becomes zero instead of rejecting the loss.

```solidity
if (reserveUsed < minReserveOut) revert InsufficientOutput();

RESERVE.forceApprove(address(VAULT), reserveUsed);
uint256 sharesBefore = VAULT.balanceOf(address(this));
VAULT.buy(reserveUsed);
RESERVE.forceApprove(address(VAULT), 0);

shares = VAULT.balanceOf(address(this)) - sharesBefore;
if (shares < minShares) revert InsufficientShares();
IERC20(address(VAULT)).safeTransfer(msg.sender, shares);

if (tokenIn != address(RESERVE)) {
    uint256 inputAfter = input.balanceOf(address(this));
    uint256 consumed = inputBefore + amountIn - inputAfter;
    uint256 unused = amountIn > consumed ? amountIn - consumed : 0;
    if (unused > 0) input.safeTransfer(msg.sender, unused);
}
```

#### Validation

After owner allowlisting, an ordinary caller controls both address roles and calldata. The venue derives authority from the zap, consumes donated LP without allowance, returns reserve that becomes caller shares, and leaves the counterasset stranded.

Validation method: Static offline source trace; checked-in probe and recorded probe output reviewed but not executed.

**Allowlist permits a venue that also serves as tokenIn** — `contracts/src/DmfZap.sol:100-115`

The address checks do not prevent an allowed contract from later being selected as both `venue` and `tokenIn`.

```solidity
function setVenue(address venue, bool allowed) external onlyOwner {
    if (
        allowed
            && (venue == address(0)
                || venue == address(RESERVE)
                || venue == address(this)
                || venue == address(VAULT))
    ) {
        revert InvalidVenue();
    }
    venueAllowed[venue] = allowed;
    emit VenueSet(venue, allowed);
}
```

**Caller selects token, venue, calldata, and floors** — `contracts/src/DmfZap.sol:147-173`

An ordinary caller can choose the allowed multi-role contract for both parameters and provide arbitrary calldata. The call runs with the zap as `msg.sender`, and all reserve output is credited by balance delta.

```solidity
function zapAndMint(
    address tokenIn,
    uint256 amountIn,
    uint256 minReserveOut,
    address venue,
    bytes calldata swapData,
    uint256 minShares
) external nonReentrant returns (uint256 shares, uint256 reserveUsed) {
    if (amountIn == 0) revert InvalidAmount();
    IERC20 input = IERC20(tokenIn);
    uint256 inputBefore = input.balanceOf(address(this));
    _pullExact(input, msg.sender, amountIn);

    uint256 reserveBefore = RESERVE.balanceOf(address(this));

    if (tokenIn == address(RESERVE)) {
        reserveUsed = amountIn;
    } else {
        if (venue == address(0)) revert InvalidVenue();
        if (!venueAllowed[venue]) revert VenueNotAllowed();
        input.forceApprove(venue, amountIn);
        (bool ok, bytes memory reason) = venue.call(swapData);
        input.forceApprove(venue, 0);
        if (!ok) _bubble(reason, SwapFailed.selector);
        reserveUsed = RESERVE.balanceOf(address(this)) - reserveBefore;
    }
}
```

**Only the caller's new atom requires allowance** — `contracts/src/DmfZap.sol:210-215`

The caller needs allowance only for `amountIn`; the donated baseline is already owned by the zap and is exposed to authority derived from the raw call.

```solidity
function _pullExact(IERC20 input, address from, uint256 amount) private {
    uint256 heldBefore = input.balanceOf(address(this));
    input.safeTransferFrom(from, address(this), amount);
    uint256 received = input.balanceOf(address(this)) - heldBefore;
    if (received < amount) revert InputShortfall(amount, received);
}
```

**Venue burns the zap's LP balance without allowance** — `contracts/src/TestGoldPool.sol:113-130`

Because the zap called the venue, `msg.sender` is the zap. The pool burns the zap's LP directly and sends both underlying tokens back; no LP allowance is used.

```solidity
function removeLiquidity(uint256 liquidity, uint256 min0, uint256 min1)
    external
    nonReentrant
    returns (uint256 amount0, uint256 amount1)
{
    if (liquidity == 0) revert InvalidAmount();
    uint256 supply = totalSupply();

    amount0 = (liquidity * reserve0) / supply;
    amount1 = (liquidity * reserve1) / supply;
    if (amount0 < min0 || amount1 < min1) revert InsufficientOutput();

    _burn(msg.sender, liquidity);
    TOKEN0.safeTransfer(msg.sender, amount0);
    TOKEN1.safeTransfer(msg.sender, amount1);
    _sync();

    emit Burn(msg.sender, amount0, amount1, liquidity);
}
```

**Reserve output becomes caller shares and prior input loss is accepted** — `contracts/src/DmfZap.sol:175-196`

Reserve obtained from the donation is deposited and all new shares go to the caller. If the venue consumes the baseline, `consumed` exceeds `amountIn` and `unused` becomes zero instead of rejecting the loss.

```solidity
if (reserveUsed < minReserveOut) revert InsufficientOutput();

RESERVE.forceApprove(address(VAULT), reserveUsed);
uint256 sharesBefore = VAULT.balanceOf(address(this));
VAULT.buy(reserveUsed);
RESERVE.forceApprove(address(VAULT), 0);

shares = VAULT.balanceOf(address(this)) - sharesBefore;
if (shares < minShares) revert InsufficientShares();
IERC20(address(VAULT)).safeTransfer(msg.sender, shares);

if (tokenIn != address(RESERVE)) {
    uint256 inputAfter = input.balanceOf(address(this));
    uint256 consumed = inputBefore + amountIn - inputAfter;
    uint256 unused = amountIn > consumed ? amountIn - consumed : 0;
    if (unused > 0) input.safeTransfer(msg.sender, unused);
}
```

**Checked-in probe constructs the one-atom attack** — `audit/2026-11-28-codex-pr-7-8/probes/CodexFindingsProbe.t.sol:187-209`

The probe donates LP, supplies one attacker atom, selects the pool as token and venue, and asserts the donation disappears while the caller receives shares.

```solidity
function test_D_donatedLpIsRedeemableByAnyCaller() public {
    uint256 zapLp = pool.balanceOf(address(this)) / 10;
    IERC20(address(pool)).transfer(address(zap), zapLp);

    uint256 attackLp = 1;
    IERC20(address(pool)).transfer(attacker, attackLp);

    uint256 goldInZapBefore = gold.balanceOf(address(zap));
    assertEq(goldInZapBefore, 0);

    bytes memory call = abi.encodeWithSelector(TestGoldPool.removeLiquidity.selector, zapLp + attackLp, 0, 0);

    vm.startPrank(attacker);
    IERC20(address(pool)).approve(address(zap), type(uint256).max);
    (uint256 shares,) = zap.zapAndMint(address(pool), attackLp, 0, address(pool), call, 0);
    vm.stopPrank();

    uint256 strandedUsd = usd.balanceOf(address(zap));
    assertGt(shares, 0, "the donated LP was converted into the caller's shares");
    assertEq(pool.balanceOf(address(zap)), 0, "the zap's donated LP is gone");
}
```

Assertions:
- `setVenue` does not prevent an allowed contract from also being `tokenIn`.
- The multi-role pool burns liquidity owned by the calling zap without an allowance.
- Post-call accounting does not reject loss of the pre-call input baseline.

Counterevidence and remaining uncertainty:
- The reserve, vault, zap, and zero address cannot be allowlisted.
- The named deployed zap is documented as owner-renounced with router-only venues.

Limitations:
- No code was executed during validation.
- The named deployment's live allowlist was not freshly queried.

#### Dataflow

donated LP in zap -\> attacker adds one LP atom -\> zap raw-calls LP contract -\> venue burns zap LP -\> reserve delta -\> vault buy -\> shares to attacker; counterasset remains in zap

- **Source:** Caller-controlled `tokenIn`, `amountIn`, `venue`, `swapData`, and floors, plus a prior zap donation.

- **Sink:** Vault shares produced from the reserve-side value of donated LP and transferred to `msg.sender`.

- **Outcome:** The caller appropriates the reserve-side donation value and strands the nonreserve side.

**Checked-in probe constructs the one-atom attack** — `audit/2026-11-28-codex-pr-7-8/probes/CodexFindingsProbe.t.sol:187-209`

The probe donates LP, supplies one attacker atom, selects the pool as token and venue, and asserts the donation disappears while the caller receives shares.

```solidity
function test_D_donatedLpIsRedeemableByAnyCaller() public {
    uint256 zapLp = pool.balanceOf(address(this)) / 10;
    IERC20(address(pool)).transfer(address(zap), zapLp);

    uint256 attackLp = 1;
    IERC20(address(pool)).transfer(attacker, attackLp);

    uint256 goldInZapBefore = gold.balanceOf(address(zap));
    assertEq(goldInZapBefore, 0);

    bytes memory call = abi.encodeWithSelector(TestGoldPool.removeLiquidity.selector, zapLp + attackLp, 0, 0);

    vm.startPrank(attacker);
    IERC20(address(pool)).approve(address(zap), type(uint256).max);
    (uint256 shares,) = zap.zapAndMint(address(pool), attackLp, 0, address(pool), call, 0);
    vm.stopPrank();

    uint256 strandedUsd = usd.balanceOf(address(zap));
    assertGt(shares, 0, "the donated LP was converted into the caller's shares");
    assertEq(pool.balanceOf(address(zap)), 0, "the zap's donated LP is gone");
}
```

**Caller selects token, venue, calldata, and floors** — `contracts/src/DmfZap.sol:147-173`

An ordinary caller can choose the allowed multi-role contract for both parameters and provide arbitrary calldata. The call runs with the zap as `msg.sender`, and all reserve output is credited by balance delta.

```solidity
function zapAndMint(
    address tokenIn,
    uint256 amountIn,
    uint256 minReserveOut,
    address venue,
    bytes calldata swapData,
    uint256 minShares
) external nonReentrant returns (uint256 shares, uint256 reserveUsed) {
    if (amountIn == 0) revert InvalidAmount();
    IERC20 input = IERC20(tokenIn);
    uint256 inputBefore = input.balanceOf(address(this));
    _pullExact(input, msg.sender, amountIn);

    uint256 reserveBefore = RESERVE.balanceOf(address(this));

    if (tokenIn == address(RESERVE)) {
        reserveUsed = amountIn;
    } else {
        if (venue == address(0)) revert InvalidVenue();
        if (!venueAllowed[venue]) revert VenueNotAllowed();
        input.forceApprove(venue, amountIn);
        (bool ok, bytes memory reason) = venue.call(swapData);
        input.forceApprove(venue, 0);
        if (!ok) _bubble(reason, SwapFailed.selector);
        reserveUsed = RESERVE.balanceOf(address(this)) - reserveBefore;
    }
}
```

**Venue burns the zap's LP balance without allowance** — `contracts/src/TestGoldPool.sol:113-130`

Because the zap called the venue, `msg.sender` is the zap. The pool burns the zap's LP directly and sends both underlying tokens back; no LP allowance is used.

```solidity
function removeLiquidity(uint256 liquidity, uint256 min0, uint256 min1)
    external
    nonReentrant
    returns (uint256 amount0, uint256 amount1)
{
    if (liquidity == 0) revert InvalidAmount();
    uint256 supply = totalSupply();

    amount0 = (liquidity * reserve0) / supply;
    amount1 = (liquidity * reserve1) / supply;
    if (amount0 < min0 || amount1 < min1) revert InsufficientOutput();

    _burn(msg.sender, liquidity);
    TOKEN0.safeTransfer(msg.sender, amount0);
    TOKEN1.safeTransfer(msg.sender, amount1);
    _sync();

    emit Burn(msg.sender, amount0, amount1, liquidity);
}
```

**Reserve output becomes caller shares and prior input loss is accepted** — `contracts/src/DmfZap.sol:175-196`

Reserve obtained from the donation is deposited and all new shares go to the caller. If the venue consumes the baseline, `consumed` exceeds `amountIn` and `unused` becomes zero instead of rejecting the loss.

```solidity
if (reserveUsed < minReserveOut) revert InsufficientOutput();

RESERVE.forceApprove(address(VAULT), reserveUsed);
uint256 sharesBefore = VAULT.balanceOf(address(this));
VAULT.buy(reserveUsed);
RESERVE.forceApprove(address(VAULT), 0);

shares = VAULT.balanceOf(address(this)) - sharesBefore;
if (shares < minShares) revert InsufficientShares();
IERC20(address(VAULT)).safeTransfer(msg.sender, shares);

if (tokenIn != address(RESERVE)) {
    uint256 inputAfter = input.balanceOf(address(this));
    uint256 consumed = inputBefore + amountIn - inputAfter;
    uint256 unused = amountIn > consumed ? amountIn - consumed : 0;
    if (unused > 0) input.safeTransfer(msg.sender, unused);
}
```

#### Reachability

Permissionless after an owner allows a multi-role token/venue and a prior donation exists; not reachable against the documented router-only, owner-renounced zap.

- **Attacker:** Ordinary unauthenticated caller.

- **Entry point:** `DmfZap.zapAndMint`.

- **Outcome:** Unauthorized conversion of prior zap-held LP into caller-owned vault shares.

Preconditions:
- Multi-role token/venue allowlisted
- Prior token donation
- Attacker owns one input atom

Limitations:
- No evidence shows the documented production routers have multi-role LP behavior.

#### Severity

**Medium** — The path grants an ordinary caller unauthorized value from prior zap-held donations. Impact is bounded to the donated balance and requires an owner-created multi-role allowlist entry; it does not reach arbitrary balances outside the zap.

Reject deployment reachability if ownership is irreversibly renounced and every allowlisted address is proven to be a distinct non-token router; raise to High only with evidence that supported production venues have this multi-role behavior or that the zap intentionally holds substantial user balances.

Impact assessment:
- **Level:** medium
- **Why:** Unauthorized asset conversion is bounded to the zap's donated balance.

Likelihood assessment:
- **Level:** low
- **Why:** Owner allowlisting of a token/venue and a prior donation must coincide.

#### Remediation

Reject routed calls when `venue == tokenIn`, and independently require the post-venue `tokenIn` balance to remain at least `inputBefore`. Compute any refund only from the post-call balance above that baseline.

Tests:
- Donate LP, call with `venue == tokenIn`, and assert the call reverts while the donation remains.
- Use a distinct malicious venue that reduces the pre-call input baseline and assert the invariant reverts.
- Verify supported routes consume at most the current caller's input and refund only current-call excess.
- Verify owner renunciation freezes a reviewed router-only allowlist.

Preventive controls:
- Enforce the call-local input-balance invariant at runtime.
- Allowlist dedicated routers, not ERC-20, LP, vault, or pool contracts with holder-authorized methods.
- Review venue addresses for multi-role behavior before allowlisting and renouncing ownership.
- Monitor unexpected token balances at the zap as protected prior state.

<a id="finding-3"></a>

### [3] Separate vault seeding lets a public buyer block launch initialization

| Field | Value |
| --- | --- |
| Severity | low |
| Confidence | high |
| Confidence rationale | Both deployment scripts end after construction, the constructor creates no seed or initialization lock, buy is public immediately, and the separate seed script defaults to reverting when supply is nonzero. |
| Category | non-atomic security initialization |
| CWE | CWE-362 |
| Affected lines | contracts/script/Deploy.s.sol:74-91, contracts/script/DeployUsdVault.s.sol:73-75, contracts/src/dmfGOLD.sol:113-132, contracts/src/dmfGOLD.sol:161-164, contracts/script/SeedFloor.s.sol:72-87, contracts/script/SeedFloor.s.sol:107-141 |

#### Summary

The gold and USD deployment scripts publish an immediately callable vault and stop before creating the permanent dead-share tail. Any reserve holder can call buy first, making totalSupply nonzero; the later default SeedFloor run then reverts. This gives an ordinary external address a bounded launch-grief capability and can force delay, immutable-address replacement, or an explicit override into attacker-influenced state.

#### Root Cause

Permanent economic initialization is split across separate public-chain workflows. The constructor exposes buy without a seed or initialization gate, while the later script assumes no caller has yet created supply.

**Gold deployment stops after vault construction** — `contracts/script/Deploy.s.sol:74`

The workflow ends after construction without approving reserve, buying shares, or transferring a permanent tail to the dead address.

```
vm.startBroadcast();

if (reserve == address(0)) {
    if (block.chainid == 42220) revert("mainnet requires an explicit RESERVE (XAUt0)");
    TestGoldReserve deployed = new TestGoldReserve(reserveCap);
    reserve = address(deployed);
    console.log("TestGoldReserve (tXAUt0)", reserve);
}

if (block.chainid == 42220 && reserve != XAUT0_CELO) {
    revert("mainnet reserve must be XAUt0 (official Tether Gold) and nothing else");
}

dmfGOLD vault = new dmfGOLD(name_, symbol_, owner, dev, reserve, feeCap);

vm.stopBroadcast();
```

**USD deployment also stops after construction** — `contracts/script/DeployUsdVault.s.sol:73`

The USD workflow has the same deploy-now, seed-later boundary.

```
vm.startBroadcast();
dmfUSD vault = new dmfUSD(owner, dev, reserve, feeCap);
vm.stopBroadcast();
```

**Constructor creates no seed or initialization lock** — `contracts/src/dmfGOLD.sol:113`

Construction sets configuration but neither mints permanent shares nor records a state that blocks public entrypoints until seeding.

```
constructor(
    string memory name_,
    string memory symbol_,
    address initialOwner,
    address _devFeeRecipient,
    address _reserve,
    uint256 _feeCap
) ERC20(name_, symbol_) ERC20Permit(name_) Ownable() {
    if (initialOwner == address(0)) revert InvalidAddress();
    if (_devFeeRecipient == address(0)) revert InvalidAddress();
    if (_reserve == address(0)) revert InvalidAddress();
    if (_feeCap == 0) revert InvalidAmount();

    devFeeRecipient = _devFeeRecipient;
    RESERVE = IERC20(_reserve);
    feeCap = _feeCap;
    if (IERC20Metadata(_reserve).decimals() != 6) revert InvalidTokenDecimals();

    _transferOwnership(initialOwner);
}
```

**Public buys are enabled immediately** — `contracts/src/dmfGOLD.sol:161`

An ordinary reserve holder can become the first buyer without an owner, seed, or initialization check.

```
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Separate seed run refuses attacker-created supply** — `contracts/script/SeedFloor.s.sol:72`

An attacker buy makes the default precondition false, stopping initialization before the intended buy-and-burn.

```
function run() external {
    Config memory c = _config();
    IDmfVault vault = IDmfVault(c.vault);
    IERC20 reserve = IERC20(vault.asset());
    require(IERC20Metadata(address(reserve)).decimals() == 6, "reserve must be 6 decimals");
    require(c.buyAmount > 0, "BUY is required");
    require(vault.totalSupply() == 0 || c.allowExisting, "vault already has supply (set ALLOW_EXISTING=1)");

    console.log("vault", c.vault);
    console.log("buyer", msg.sender);
    console.log("ops", c.ops);
    console.log("reserve", address(reserve));
    console.log("reserve in", c.buyAmount);

    Seeded memory r = _buyAndBurn(vault, reserve, c);
    _check(vault, c, r);
}
```

**Existing-supply override defaults off** — `contracts/script/SeedFloor.s.sol:98`

The safe default prevents silent continuation but turns a first public buy into an effective launch-grief primitive.

```
function _config() private view returns (Config memory c) {
    c.vault = vm.envAddress("VAULT");
    c.buyAmount = vm.envUint("BUY");
    c.burn = vm.envOr("BURN", uint256(1)) == 1;
    c.ops = vm.envOr("OPS", IDmfVault(c.vault).devFeeRecipient());
    c.opsKeep = vm.envOr("OPS_KEEP", uint256(0));
    c.allowExisting = vm.envOr("ALLOW_EXISTING", uint256(0)) == 1;
}
```

#### Validation

The attacker-controlled buy is reachable between construction and seeding and deterministically makes the default SeedFloor precondition false. The fail-closed check and zap guard limit downstream exposure but do not close the ordering window.

Validation method: Static offline source trace with independent review; no scripts, tests, builds, or chain calls executed.

**Gold deployment stops after vault construction** — `contracts/script/Deploy.s.sol:74`

The workflow ends after construction without approving reserve, buying shares, or transferring a permanent tail to the dead address.

```
vm.startBroadcast();

if (reserve == address(0)) {
    if (block.chainid == 42220) revert("mainnet requires an explicit RESERVE (XAUt0)");
    TestGoldReserve deployed = new TestGoldReserve(reserveCap);
    reserve = address(deployed);
    console.log("TestGoldReserve (tXAUt0)", reserve);
}

if (block.chainid == 42220 && reserve != XAUT0_CELO) {
    revert("mainnet reserve must be XAUt0 (official Tether Gold) and nothing else");
}

dmfGOLD vault = new dmfGOLD(name_, symbol_, owner, dev, reserve, feeCap);

vm.stopBroadcast();
```

**Public buys are enabled immediately** — `contracts/src/dmfGOLD.sol:161`

An ordinary reserve holder can become the first buyer without an owner, seed, or initialization check.

```
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Separate seed run refuses attacker-created supply** — `contracts/script/SeedFloor.s.sol:72`

An attacker buy makes the default precondition false, stopping initialization before the intended buy-and-burn.

```
function run() external {
    Config memory c = _config();
    IDmfVault vault = IDmfVault(c.vault);
    IERC20 reserve = IERC20(vault.asset());
    require(IERC20Metadata(address(reserve)).decimals() == 6, "reserve must be 6 decimals");
    require(c.buyAmount > 0, "BUY is required");
    require(vault.totalSupply() == 0 || c.allowExisting, "vault already has supply (set ALLOW_EXISTING=1)");

    console.log("vault", c.vault);
    console.log("buyer", msg.sender);
    console.log("ops", c.ops);
    console.log("reserve", address(reserve));
    console.log("reserve in", c.buyAmount);

    Seeded memory r = _buyAndBurn(vault, reserve, c);
    _check(vault, c, r);
}
```

**Zap launchers require the finished tail** — `contracts/src/DeployGuards.sol:89`

This contains downstream zap exposure but does not stop direct public buys or make construction and seeding atomic.

```
function requireSeeded(address vaultAddress) internal view {
    require(
        IERC20(vaultAddress).balanceOf(DEAD) >= MIN_DEAD_TAIL,
        "VAULT is not seeded: dead-address tail below MIN_DEAD_TAIL; seed it before any buy path"
    );
}
```

#### Dataflow

deployment -\> publicly callable uninitialized vault -\> attacker buy -\> totalSupply \> 0 -\> separate SeedFloor.run -\> precondition revert

- **Source:** Attacker-controlled reserve deposit and transaction ordering.

- **Sink:** The totalSupply check in SeedFloor.run.

- **Outcome:** The intended launch cannot finish at that address without delay, redeployment, or an explicit override.

**Gold deployment stops after vault construction** — `contracts/script/Deploy.s.sol:74`

The workflow ends after construction without approving reserve, buying shares, or transferring a permanent tail to the dead address.

```
vm.startBroadcast();

if (reserve == address(0)) {
    if (block.chainid == 42220) revert("mainnet requires an explicit RESERVE (XAUt0)");
    TestGoldReserve deployed = new TestGoldReserve(reserveCap);
    reserve = address(deployed);
    console.log("TestGoldReserve (tXAUt0)", reserve);
}

if (block.chainid == 42220 && reserve != XAUT0_CELO) {
    revert("mainnet reserve must be XAUt0 (official Tether Gold) and nothing else");
}

dmfGOLD vault = new dmfGOLD(name_, symbol_, owner, dev, reserve, feeCap);

vm.stopBroadcast();
```

**Public buys are enabled immediately** — `contracts/src/dmfGOLD.sol:161`

An ordinary reserve holder can become the first buyer without an owner, seed, or initialization check.

```
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Separate seed run refuses attacker-created supply** — `contracts/script/SeedFloor.s.sol:72`

An attacker buy makes the default precondition false, stopping initialization before the intended buy-and-burn.

```
function run() external {
    Config memory c = _config();
    IDmfVault vault = IDmfVault(c.vault);
    IERC20 reserve = IERC20(vault.asset());
    require(IERC20Metadata(address(reserve)).decimals() == 6, "reserve must be 6 decimals");
    require(c.buyAmount > 0, "BUY is required");
    require(vault.totalSupply() == 0 || c.allowExisting, "vault already has supply (set ALLOW_EXISTING=1)");

    console.log("vault", c.vault);
    console.log("buyer", msg.sender);
    console.log("ops", c.ops);
    console.log("reserve", address(reserve));
    console.log("reserve in", c.buyAmount);

    Seeded memory r = _buyAndBurn(vault, reserve, c);
    _check(vault, c, r);
}
```

#### Reachability

Reachable during future deploy-to-seed windows by any holder of the configured reserve; the named documented deployments are already seeded.

- **Attacker:** Ordinary unauthenticated reserve holder.

- **Entry point:** dmfGOLD.buy on the newly deployed vault.

- **Outcome:** Bounded launch grief and pressure to accept attacker-influenced pre-seed state.

#### Severity

**Low** — The complete public path establishes additional unauthorized launch disruption, but not theft or control of protected funds. The attacker must transact during the short deploy-to-seed window and commit reserve; the direct effect is retry, delay, or redeployment.

Raise severity if a committed production address, funded launch, or integration is shown to suffer material loss or prolonged outage. Reject deployment reachability if construction and permanent seeding become atomic or public buys are gated until initialization.

#### Remediation

Create and verify the permanent dead-address tail in the same transaction that creates the vault, or add an irreversible initialization state that blocks public buys until an authorized atomic seed establishes the tail.

Tests:
- After deployment, assert the dead-address balance is already at least 1,000 shares.
- Assert ordinary addresses cannot buy before permanent initialization.
- Attempt adversarial first buys around both gold and USD launch paths and prove they cannot make initialization fail or alter its initial ratio.
- After initialization, assert public buys work and supply can never fall below the permanent tail.

Preventive controls:
- Use an atomic deployment factory or constructor-funded seed.
- Gate public buys on an irreversible initialized flag if constructor seeding is impractical.
- Treat ALLOW\_EXISTING as exceptional recovery requiring explicit state review.
- Verify the dead tail before publishing the address or deploying a zap.
