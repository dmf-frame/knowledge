# Security Review: celo-minipay

## Scope

Reviewed all 90 paths emitted by the hosted scope inventory for git revision b86df7b6d5f0823e303e2ffe02900a0516197445, including contracts/src, deployment scripts, Foundry tests, Certora artifacts, CI, and prior audit evidence.

- Scan mode: scoped_path
- Target kind: git\_revision
- Target ID: target\_sha256\_8623b5fb08de38e5d33b6c08a636373aeba4a3bd8b484f4f70e53bdaf5d085c0
- Revision: b86df7b6d5f0823e303e2ffe02900a0516197445
- Included paths: .github/workflows/ci.yml, DAYBREAK.md, audit/2026-11-28-codex-pr-7-8, audit/2026-11-defence-factory/BRIEF.md, audit/2026-11-defence-factory/EVIDENCE.md, audit/2026-11-defence-factory/slither.txt, audit/2026-12-05-dmf-celo-security-assessment.md, contracts/certora, contracts/foundry.toml, contracts/remappings.txt, contracts/script, contracts/scripts/check-reserve-sites.py, contracts/src, contracts/test
- Excluded paths: none
- Artifacts reviewed: All 90 hosted-scoped paths, Core vault, zap, deployment guard, interface, and test-token contracts, All scoped deployment and operational scripts, Scoped Foundry, Halmos, live-fixture, and Certora tests/specifications, Scoped audit probes, recorded outputs, dispositions, and self-assessment documents
- Scan context: Applied root SECURITY.md. Third-party issuer powers and wallet/WebView behavior were excluded. No saved repository threat model was supplied.

Limitations and exclusions:
- Current live deployment state and allowlists were not independently verified.
- No target source files were modified and no discovered credential was used.
- The dmfUSD exploit inherits identical code; its exact larger-cap numeric sequence was not separately enumerated.
- Excluded miniapp/\*\*: Excluded from review
- Excluded Third-party token issuer and external router implementations: Excluded from review
- Excluded miniapp/\*\*: Excluded from review
- Excluded Third-party token issuer and external router implementations: Excluded from review

### Scan Summary

| Field | Value |
| --- | --- |
| Scan outcome | completed |
| Reportable findings | 3 |
| Severity mix | high: 1, medium: 2 |
| Confidence mix | high: 3 |
| Validation mode | Independent baseline audit, focused investigations, parent source review, exact formula replay, and source-backed countercontrol analysis |

Canonical artifacts: `scan-manifest.json` and `findings.json`. This report is a deterministic projection of those files.

## Threat Model

The authorized target is a Celo smart-contract system comprising immutable dmfGOLD/dmfUSD reserve vaults, the optional DmfZap swap-and-mint adapter, deployment guards/scripts, tests, and formal-verification artifacts. Public callers can buy, burn, refund, and route caller-selected calldata to an allowed zap venue. Fresh vaults begin at zero supply and seeding is a separate operation. The vault owner is trusted only to rotate the developer-fee recipient; the zap owner is trusted only to curate venue addresses.

### Assets

- Accounted XAUt0/USDT reserves held by dmfGOLD and dmfUSD
- Vault share balances and each holder's redemption allocation
- Caller inputs and third-party token balances already held by DmfZap
- DmfZap's per-call approvals and venue allowlist
- Immutable deployment configuration and the permanent dead-share launch floor

### Trust Boundaries

- Permissionless vault calls -\> share supply, accounted reserves, and reserve payouts
- Integer fee/share conversions and burn -\> allocation between incumbent and later depositors
- Caller-controlled zap parameters and calldata -\> low-level call executed with DmfZap identity
- Pre-call zap token balances -\> authority temporarily given to an allowed venue
- Deployment scripts and operator-selected addresses -\> public immutable vault/zap configuration
- External reserve tokens and routers -\> contract accounting; issuer powers remain an accepted external risk

### Attacker Capabilities

- An ordinary EOA or contract can become the first buyer of a fresh vault and call buy, burn, and refund in an arbitrary sequence
- An attacker can front-run, back-run, or pre-position state before a victim obtains a quote
- A zap caller chooses tokenIn, amountIn, minReserveOut, an already allowed venue, arbitrary swapData, and minShares
- An attacker may deploy contracts and transfer tokens directly to vault or zap addresses, but cannot add a venue without zap-owner action
- No owner, deployer, reserve-issuer, or trusted-router key compromise is assumed

### Security Objectives

- No holder can turn burn and conversion rounding into a profitable transfer from a later depositor
- Backing per token must not decrease and payouts must not exceed a holder's computed entitlement or vault holdings
- Only reserve received through buy is credited; direct vault donations remain unallocated
- A zap call must preserve every token balance that existed before that caller's input
- Allowed venue calls and approvals must be confined to the current caller's input
- Every mainnet launch path must enforce the permanent seed/dead-tail assumption before routing users
- No source reader should obtain credentials or signing authority

### Assumptions

- Official XAUt0 and Celo USDT are six-decimal, non-fee-on-transfer reserves; issuer freeze/upgrade powers are out of scope
- A venue may be multi-role, including an ERC20 or LP token, unless source explicitly rejects that relationship
- Contracts are immutable; contract fixes require redeployment
- Repository statements about current live addresses and balances are supporting historical evidence only; no live chain was contacted
- The target is the supplied git revision, so optional deployment/configuration prerequisites are stated rather than assumed absent

## Findings

| Finding | Severity | Confidence | Detailed write-up |
| --- | --- | --- | --- |
| [First buyer can ratchet an unseeded vault and steal nearly half of a later deposit](#finding-1) | high | high | inline below |
| [Zap caller can redeem donated LP tokens through a multi-role venue and take the reserve shares](#finding-2) | medium | high | inline below |
| [DeployZapOnly can publish and renounce an unseeded vault that remains vulnerable to first-buyer theft](#finding-3) | medium | high | inline below |

### Confidence Scale

| Label | Meaning |
| --- | --- |
| high | Direct evidence supports the finding with no material unresolved blocker. |
| medium | Evidence supports a plausible issue, but material runtime or reachability proof remains. |
| low | Evidence is incomplete and the item is retained only for explicit follow-up. |

<a id="finding-1"></a>

### [1] First buyer can ratchet an unseeded vault and steal nearly half of a later deposit

| Field | Value |
| --- | --- |
| Severity | high |
| Confidence | high |
| Confidence rationale | Two independent source reviews and an exact integer replay agree on every current Solidity transition. The replay corrects the first burn to 1,196 shares, then reproduces final reserves, supply, attacker profit, and victim loss exactly. |
| Category | Share-allocation accounting and rounding |
| CWE | CWE-682 |
| Affected lines | contracts/src/dmfGOLD.sol:161-164, contracts/src/dmfGOLD.sol:185-191, contracts/src/dmfGOLD.sol:209-260, contracts/src/dmfGOLD.sol:265-275, contracts/src/dmfGOLD.sol:288-316, contracts/src/dmfUSD.sol:34-37 |

#### Summary

An ordinary first buyer can keep sole ownership of the 400-share burn floor, repeatedly deposit and burn newly minted shares while developer-share minting rounds to zero, and raise the value of one share without losing its principal. A later buyer's deposit then rounds to one share; the incumbent refunds its 400 shares and captures the discarded reserve value. An exact current-source trace yields 97,361 reserve atoms of attacker profit and a 97,629-atom victim loss.

#### Root Cause

A fee-free first buy can leave all shares with one attacker. The burn guard mistakes total supply for a protective tail, while floor-rounded developer-share conversion lets adaptive deposits keep the developer balance at zero. Repeated deposit-and-burn cycles therefore concentrate all reserves into 400 attacker-owned shares. A later deposit rounds to one share and the capped refund fee lets the attacker realize the discarded value.

**Unbounded public buy entry point** — `contracts/src/dmfGOLD.sol:161-164`

Any caller can make the first and subsequent deposits. This entry point supplies no minimum share or maximum rounding-loss condition.

```solidity
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**User and developer reserve values both floor to shares** — `contracts/src/dmfGOLD.sol:209-220`

The attacker chooses deposits that mint user shares but make the smaller developer commission worth less than one share, so the developer mint floors to zero and no independent tail appears.

```solidity
function _buyInternal(address buyer, uint256 reserveTotal) private returns (uint256 tokensToMint) {
    uint256 reservesBefore = accountedReserves;
    uint256 supplyBefore = totalSupply();
    (uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(reserveTotal);
    uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
    uint256 userNetAssets = reserveTotal - totalFeeReserve;

    tokensToMint = _convertAssetsToShares(userNetAssets, reservesBefore, supplyBefore);
    uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);
```

**Fee-free first buy can create no dead-share floor** — `contracts/src/dmfGOLD.sol:230-235`

For the 399-atom first buy the fee, developer shares, and reserves-to-supply gap are all zero, leaving all 399 shares under attacker control.

```solidity
uint256 deadShares;
if (supplyBefore == 0) {
    uint256 reservesAfter = reservesBefore + reserveTotal;
    uint256 supplyAfter = tokensToMint + devCommissionShares;
    if (reservesAfter > supplyAfter) deadShares = reservesAfter - supplyAfter;
}
```

**Burn guard permits an attacker-owned 400-share supply** — `contracts/src/dmfGOLD.sol:185-191`

The check constrains only aggregate supply. It allows repeated burns back to exactly 400 even when the attacker owns every surviving share, so burned value remains economically owned by the attacker.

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

**Downward integer conversion suppresses the protective tail** — `contracts/src/dmfGOLD.sol:335-348`

Both conversions round down. As reserves grow against 400 shares, the developer commission repeatedly converts to zero shares, while the victim loses the remainder below its second share.

```solidity
function _convertAssetsToShares(uint256 assets, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (assets == 0) return 0;
    if (supply == 0) return assets;
    if (reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(assets, supply, reserves);
}

function _convertSharesToAssets(uint256 shares, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (shares == 0) return 0;
    if (supply == 0 || reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(shares, reserves, supply);
}
```

**Capped-fee refund realizes the victim-funded remainder** — `contracts/src/dmfGOLD.sol:294-316`

After the victim receives one share, the attacker's 400 shares represent nearly all combined reserves. The capped fee is subtracted, and the remaining victim-funded value is transferred to the attacker.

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

**dmfUSD inherits the vulnerable accounting unchanged** — `contracts/src/dmfUSD.sol:34-37`

The USD vault changes only constructor parameters; it inherits the same first-buy, conversion, burn, and refund behavior.

```solidity
contract dmfUSD is dmfGOLD {
    constructor(address initialOwner, address devFeeRecipient, address usdt, uint256 feeCap)
        dmfGOLD("DMF USD", "dmfUSD", initialOwner, devFeeRecipient, usdt, feeCap)
    {}
}
```

#### Validation

With feeCap 5,000, deposits of 399, 1,199, 3,999, 13,999, 49,199, 171,999, 601,999, and 40,000,000 atoms, followed by burns back to supply 400, leave reserves 40,842,793 and all 400 shares with the attacker. A 204,724-atom victim deposit mints one share. Refunding the attacker's 400 shares pays 40,940,154, a 97,361-atom profit; the victim later receives 107,095 and loses 97,629 atoms.

Validation method: Independent static source trace and exact integer replay of the Solidity formulas

**User and developer reserve values both floor to shares** — `contracts/src/dmfGOLD.sol:209-220`

The attacker chooses deposits that mint user shares but make the smaller developer commission worth less than one share, so the developer mint floors to zero and no independent tail appears.

```solidity
function _buyInternal(address buyer, uint256 reserveTotal) private returns (uint256 tokensToMint) {
    uint256 reservesBefore = accountedReserves;
    uint256 supplyBefore = totalSupply();
    (uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(reserveTotal);
    uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
    uint256 userNetAssets = reserveTotal - totalFeeReserve;

    tokensToMint = _convertAssetsToShares(userNetAssets, reservesBefore, supplyBefore);
    uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);
```

**Fee-free first buy can create no dead-share floor** — `contracts/src/dmfGOLD.sol:230-235`

For the 399-atom first buy the fee, developer shares, and reserves-to-supply gap are all zero, leaving all 399 shares under attacker control.

```solidity
uint256 deadShares;
if (supplyBefore == 0) {
    uint256 reservesAfter = reservesBefore + reserveTotal;
    uint256 supplyAfter = tokensToMint + devCommissionShares;
    if (reservesAfter > supplyAfter) deadShares = reservesAfter - supplyAfter;
}
```

**Burn guard permits an attacker-owned 400-share supply** — `contracts/src/dmfGOLD.sol:185-191`

The check constrains only aggregate supply. It allows repeated burns back to exactly 400 even when the attacker owns every surviving share, so burned value remains economically owned by the attacker.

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

**Downward integer conversion suppresses the protective tail** — `contracts/src/dmfGOLD.sol:335-348`

Both conversions round down. As reserves grow against 400 shares, the developer commission repeatedly converts to zero shares, while the victim loses the remainder below its second share.

```solidity
function _convertAssetsToShares(uint256 assets, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (assets == 0) return 0;
    if (supply == 0) return assets;
    if (reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(assets, supply, reserves);
}

function _convertSharesToAssets(uint256 shares, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (shares == 0) return 0;
    if (supply == 0 || reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(shares, reserves, supply);
}
```

**Capped-fee refund realizes the victim-funded remainder** — `contracts/src/dmfGOLD.sol:294-316`

After the victim receives one share, the attacker's 400 shares represent nearly all combined reserves. The capped fee is subtracted, and the remaining victim-funded value is transferred to the attacker.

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

Assertions:
- The first 399-atom buy mints 399 attacker shares, zero developer shares, and zero dead shares.
- The first adaptive burn is 1,196 of 1,197 newly minted shares, leaving total supply exactly 400; later burns equal each step's user mint.
- Every developer-share conversion in the setup, victim buy, and refunds floors to zero.
- A post-ratchet quote returns one share, so buyWithMinShares(..., 1) and DmfZap minShares=1 do not protect a victim quoting the manipulated state.
- The attacker profit and victim loss arise from current source without exceeding gross entitlement or breaking aggregate solvency.

Counterevidence and remaining uncertainty:
- A permanent inaccessible 1,000-share dead tail prevents the attacker from owning all surviving supply and blocks this exact construction.
- A minimum of two shares for the demonstrated victim deposit reverts, but the truthful post-ratchet contract quote is one.
- The attack requires a fresh/unseeded vault, about 40.84 reserve tokens of temporarily locked capital in the gold trace, eight buys, seven burns, and a later victim.
- Repository documents claim the assessed live vaults were seeded; live state was not contacted or independently verified.

Limitations:
- The replay was arithmetic and source-based; no target files were modified and no live chain was queried.
- The exact USD sequence was not separately enumerated, but dmfUSD inherits the same code and its configured fee cap changes only the required scale.

#### Dataflow

fresh zero supply -\> fee-free 399-atom buy -\> repeated floor-rounded buys -\> burn back to attacker-owned supply 400 -\> victim deposit rounds to one share -\> attacker refund captures remainder

- **Source:** permissionless buy and burn calls plus attacker-selected deposit sizes

- **Sink:** reserve payout from the victim-funded accounted reserve

- **Outcome:** attacker gains 97,361 atoms while the demonstrated victim loses 97,629 atoms

Transformations:
- Fee and share calculations floor to integers.
- Burn concentrates backing without moving reserve.
- The refund fee is capped even after the ratio is highly inflated.

**Unbounded public buy entry point** — `contracts/src/dmfGOLD.sol:161-164`

Any caller can make the first and subsequent deposits. This entry point supplies no minimum share or maximum rounding-loss condition.

```solidity
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Burn guard permits an attacker-owned 400-share supply** — `contracts/src/dmfGOLD.sol:185-191`

The check constrains only aggregate supply. It allows repeated burns back to exactly 400 even when the attacker owns every surviving share, so burned value remains economically owned by the attacker.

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

**Capped-fee refund realizes the victim-funded remainder** — `contracts/src/dmfGOLD.sol:294-316`

After the victim receives one share, the attacker's 400 shares represent nearly all combined reserves. The capped fee is subtracted, and the remaining victim-funded value is transferred to the attacker.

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

**User and developer reserve values both floor to shares** — `contracts/src/dmfGOLD.sol:209-220`

The attacker chooses deposits that mint user shares but make the smaller developer commission worth less than one share, so the developer mint floors to zero and no independent tail appears.

```solidity
function _buyInternal(address buyer, uint256 reserveTotal) private returns (uint256 tokensToMint) {
    uint256 reservesBefore = accountedReserves;
    uint256 supplyBefore = totalSupply();
    (uint256 devCommissionReserve, uint256 backingFeeReserve) = _computeVariableFees(reserveTotal);
    uint256 totalFeeReserve = devCommissionReserve + backingFeeReserve;
    uint256 userNetAssets = reserveTotal - totalFeeReserve;

    tokensToMint = _convertAssetsToShares(userNetAssets, reservesBefore, supplyBefore);
    uint256 devCommissionShares = _convertAssetsToShares(devCommissionReserve, reservesBefore, supplyBefore);
```

**Downward integer conversion suppresses the protective tail** — `contracts/src/dmfGOLD.sol:335-348`

Both conversions round down. As reserves grow against 400 shares, the developer commission repeatedly converts to zero shares, while the victim loses the remainder below its second share.

```solidity
function _convertAssetsToShares(uint256 assets, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (assets == 0) return 0;
    if (supply == 0) return assets;
    if (reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(assets, supply, reserves);
}

function _convertSharesToAssets(uint256 shares, uint256 reserves, uint256 supply) private pure returns (uint256) {
    if (shares == 0) return 0;
    if (supply == 0 || reserves == 0) revert InsufficientReserves();
    return Math.mulDiv(shares, reserves, supply);
}
```

#### Reachability

The default constructor state is empty and public. Vault deployment and SeedFloor are separate operations, and DeployZapOnly does not enforce the sibling launcher's dead-tail check. Any unprivileged caller who becomes the first buyer can establish the state before a victim or launch flow uses the vault.

- **Attacker:** ordinary external EOA or contract with reserve capital

- **Entry point:** dmfGOLD.buy / dmfGOLD.burn / dmfGOLD.refund, inherited by dmfUSD

- **Outcome:** profitable cross-user reserve reallocation

Preconditions:
- No permanent non-attacker share tail exists before the first buy.
- The attacker can temporarily supply the setup reserve.
- A later depositor accepts the manipulated current quote or uses plain buy.

Existing controls:
- A verified permanent dead-share floor blocks sole ownership.
- A minimum-share value set before the ratchet, or an independent maximum-rounding-loss rule, reverts the victim leg.

Limitations:
- The scoped repository describes existing live vaults as seeded, but this offline scan did not verify current chain state.

**Unbounded public buy entry point** — `contracts/src/dmfGOLD.sol:161-164`

Any caller can make the first and subsequent deposits. This entry point supplies no minimum share or maximum rounding-loss condition.

```solidity
function buy(uint256 reserveAmount) external nonReentrant {
    if (reserveAmount == 0) revert InvalidAmount();
    _buyInternal(msg.sender, reserveAmount);
}
```

**Fee-free first buy can create no dead-share floor** — `contracts/src/dmfGOLD.sol:230-235`

For the 399-atom first buy the fee, developer shares, and reserves-to-supply gap are all zero, leaving all 399 shares under attacker control.

```solidity
uint256 deadShares;
if (supplyBefore == 0) {
    uint256 reservesAfter = reservesBefore + reserveTotal;
    uint256 supplyAfter = tokensToMint + devCommissionShares;
    if (reservesAfter > supplyAfter) deadShares = reservesAfter - supplyAfter;
}
```

**Burn guard permits an attacker-owned 400-share supply** — `contracts/src/dmfGOLD.sol:185-191`

The check constrains only aggregate supply. It allows repeated burns back to exactly 400 even when the attacker owns every surviving share, so burned value remains economically owned by the attacker.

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

**Capped-fee refund realizes the victim-funded remainder** — `contracts/src/dmfGOLD.sol:294-316`

After the victim receives one share, the attacker's 400 shares represent nearly all combined reserves. The capped fee is subtracted, and the remaining victim-funded value is transferred to the attacker.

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

#### Severity

**High** — The default fresh-vault state gives an unprivileged caller a demonstrated positive-profit path across the user-fund boundary. The exact trace takes 47.69% of a later deposit, and the amount scales with attacker capital while the attacker's abort loss is bounded by the refund fee cap. Exploitation requires a fresh/unseeded vault, substantial temporarily locked capital, and a later depositor, but no privileged key.

Lower the deployment-specific risk only after proving every user-reachable vault was atomically given a permanent inaccessible tail before any public buy and that every launch path enforces it; evidence of a live unseeded user-facing vault with material deposits would further strengthen the High assessment.

Impact assessment:
- **Level:** high
- **Why:** The attacker takes nearly half of the demonstrated user deposit and the value scales with attacker capital.

Likelihood assessment:
- **Level:** medium
- **Why:** The path is permissionless but needs a fresh/unseeded vault, multiple setup transactions, significant temporary capital, and a later depositor.

#### Remediation

Enforce a non-burnable economic offset in the vault itself before any public operation: use virtual shares/assets or atomically mint a sufficiently large permanent backed floor in construction/initialization. Do not rely on totalSupply \>= 400 or a later deployment script. If burn remains, require and prove a non-caller, non-redeemable tail and add an on-chain maximum rounding-loss bound; a minShares value derived from the already manipulated quote is insufficient.

Tests:
- Reproduce the exact eight deposits, seven burns, victim buy, and attacker refund; assert attacker profit is non-positive.
- Run the same adaptive sequence against both gold and USD fee caps.
- Fuzz repeated buy/burn-to-floor cycles while maximizing attacker profit across a second depositor.
- Assert no public buy is possible before the permanent floor is established and cannot be removed.

Preventive controls:
- Deploy and seed atomically, then expose the address only after verifying the permanent floor.
- Require every launch path and release gate to check the same on-chain seed invariant.
- Monitor dead-share balance and low-supply states for every user-facing immutable vault.

<a id="finding-2"></a>

### [2] Zap caller can redeem donated LP tokens through a multi-role venue and take the reserve shares

| Field | Value |
| --- | --- |
| Severity | medium |
| Confidence | high |
| Confidence rationale | The source trace is direct and three independent reviews agree. The scoped executable probe records 6,256,096 pre-existing LP atoms consumed and 99,749 shares minted to a caller that supplied one LP atom. |
| Category | Call-local balance authorization |
| CWE | CWE-441 |
| Affected lines | contracts/src/DmfZap.sol:101-115, contracts/src/DmfZap.sol:147-196, contracts/src/TestGoldPool.sol:113-130, contracts/script/DeployZap.s.sol:54-60 |

#### Summary

DmfZap restricts the venue address but does not forbid an allowed venue from also being tokenIn or require the post-call token balance to preserve the pre-call baseline. Caller-supplied calldata therefore runs as the zap against a multi-role LP venue and can redeem LP held before the call; the reserve output is deposited and the resulting vault shares are sent to the caller.

#### Root Cause

The venue allowlist validates an address but not its relationship to tokenIn. Caller calldata then executes as DmfZap, and the final input accounting treats any decrease below the pre-call baseline as valid consumption. A multi-role LP venue can therefore redeem earlier zap holdings and route the reserve half into attacker-owned shares.

**Allowlist omits venue/token role separation** — `contracts/src/DmfZap.sol:101-115`

The owner cannot allowlist the reserve, vault, zap, or zero, but an ERC20/LP token may still be an allowed venue and later be selected as tokenIn.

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

**Caller calldata executes with zap identity** — `contracts/src/DmfZap.sol:147-173`

The ordinary caller selects tokenIn, an already allowed venue, and arbitrary calldata. The low-level call makes DmfZap the venue's msg.sender, granting methods based on caller-owned balances authority over the zap's holdings.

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
```

**Multi-role venue burns LP owned by its caller** — `contracts/src/TestGoldPool.sol:113-130`

When invoked through venue.call, msg.sender is DmfZap. The caller can request redemption of the newly supplied LP plus LP already held by the zap without relying on the transient allowance.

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

**Reserve derived from prior LP becomes caller shares** — `contracts/src/DmfZap.sol:175-186`

The reserve-side proceeds of redeeming the zap's earlier LP balance are deposited, and every newly minted share is transferred to the attacking caller.

```solidity
if (reserveUsed < minReserveOut) revert InsufficientOutput();

RESERVE.forceApprove(address(VAULT), reserveUsed);
uint256 sharesBefore = VAULT.balanceOf(address(this));
VAULT.buy(reserveUsed);
RESERVE.forceApprove(address(VAULT), 0);

shares = VAULT.balanceOf(address(this)) - sharesBefore;
if (shares < minShares) revert InsufficientShares();
IERC20(address(VAULT)).safeTransfer(msg.sender, shares);
```

**Refund accounting accepts consumption below the pre-call baseline** — `contracts/src/DmfZap.sol:188-196`

When the venue leaves inputAfter below inputBefore, consumed exceeds amountIn and unused becomes zero. There is no revert requiring preservation of the pre-call balance.

```solidity
if (tokenIn != address(RESERVE)) {
    uint256 inputAfter = input.balanceOf(address(this));
    uint256 consumed = inputBefore + amountIn - inputAfter;
    uint256 unused = amountIn > consumed ? amountIn - consumed : 0;
    if (unused > 0) input.safeTransfer(msg.sender, unused);
}
```

#### Validation

The probe donates LP to the zap, supplies one LP atom from the attacker, calls removeLiquidity for the combined balance through tokenIn == venue, and completes zapAndMint. It records 6,256,096 prior LP atoms consumed, 99,749 shares minted to the caller, and 391,393,750 units of the other pool token stranded.

Validation method: Independent source trace cross-checked against the scoped regression probe and its recorded output

**Allowlist omits venue/token role separation** — `contracts/src/DmfZap.sol:101-115`

The owner cannot allowlist the reserve, vault, zap, or zero, but an ERC20/LP token may still be an allowed venue and later be selected as tokenIn.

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

**Caller calldata executes with zap identity** — `contracts/src/DmfZap.sol:147-173`

The ordinary caller selects tokenIn, an already allowed venue, and arbitrary calldata. The low-level call makes DmfZap the venue's msg.sender, granting methods based on caller-owned balances authority over the zap's holdings.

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
```

**Multi-role venue burns LP owned by its caller** — `contracts/src/TestGoldPool.sol:113-130`

When invoked through venue.call, msg.sender is DmfZap. The caller can request redemption of the newly supplied LP plus LP already held by the zap without relying on the transient allowance.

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

**Reserve derived from prior LP becomes caller shares** — `contracts/src/DmfZap.sol:175-186`

The reserve-side proceeds of redeeming the zap's earlier LP balance are deposited, and every newly minted share is transferred to the attacking caller.

```solidity
if (reserveUsed < minReserveOut) revert InsufficientOutput();

RESERVE.forceApprove(address(VAULT), reserveUsed);
uint256 sharesBefore = VAULT.balanceOf(address(this));
VAULT.buy(reserveUsed);
RESERVE.forceApprove(address(VAULT), 0);

shares = VAULT.balanceOf(address(this)) - sharesBefore;
if (shares < minShares) revert InsufficientShares();
IERC20(address(VAULT)).safeTransfer(msg.sender, shares);
```

**Refund accounting accepts consumption below the pre-call baseline** — `contracts/src/DmfZap.sol:188-196`

When the venue leaves inputAfter below inputBefore, consumed exceeds amountIn and unused becomes zero. There is no revert requiring preservation of the pre-call balance.

```solidity
if (tokenIn != address(RESERVE)) {
    uint256 inputAfter = input.balanceOf(address(this));
    uint256 consumed = inputBefore + amountIn - inputAfter;
    uint256 unused = amountIn > consumed ? amountIn - consumed : 0;
    if (unused > 0) input.safeTransfer(msg.sender, unused);
}
```

Assertions:
- The attacker needs no zap ownership and no stale allowance.
- The reserve floor and share floor are lower bounds selected by the attacker and do not reject excess output derived from a prior balance.
- The reserve itself cannot be a venue; the exploit uses newly delivered reserve from redeeming the LP position.
- The current source has neither venue == tokenIn rejection nor inputAfter \>= inputBefore enforcement.

Counterevidence and remaining uncertainty:
- Only the owner can add the multi-role venue.
- The concrete TestGoldPool witness rejects Celo mainnet construction and proves the generic contract shape rather than a live mainnet configuration.
- Conventional separate-role routers can normally spend only the amountIn allowance.
- Repository documents claim the assessed live allowlist contains routers and is renounced; this offline scan did not verify chain state.

Limitations:
- No claim is made that a currently deployed production zap has an LP/token venue allowlisted.

#### Dataflow

prior LP donation -\> caller's one-atom LP input -\> allowed venue.call as DmfZap -\> venue burns zap LP -\> reserve delta -\> vault buy -\> shares to caller

- **Source:** caller-controlled tokenIn, venue, and swapData

- **Sink:** DmfZap's pre-call LP-token balance

- **Outcome:** the reserve portion becomes vault shares owned by the caller

**Caller calldata executes with zap identity** — `contracts/src/DmfZap.sol:147-173`

The ordinary caller selects tokenIn, an already allowed venue, and arbitrary calldata. The low-level call makes DmfZap the venue's msg.sender, granting methods based on caller-owned balances authority over the zap's holdings.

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
```

**Multi-role venue burns LP owned by its caller** — `contracts/src/TestGoldPool.sol:113-130`

When invoked through venue.call, msg.sender is DmfZap. The caller can request redemption of the newly supplied LP plus LP already held by the zap without relying on the transient allowance.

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

**Reserve derived from prior LP becomes caller shares** — `contracts/src/DmfZap.sol:175-186`

The reserve-side proceeds of redeeming the zap's earlier LP balance are deposited, and every newly minted share is transferred to the attacking caller.

```solidity
if (reserveUsed < minReserveOut) revert InsufficientOutput();

RESERVE.forceApprove(address(VAULT), reserveUsed);
uint256 sharesBefore = VAULT.balanceOf(address(this));
VAULT.buy(reserveUsed);
RESERVE.forceApprove(address(VAULT), 0);

shares = VAULT.balanceOf(address(this)) - sharesBefore;
if (shares < minShares) revert InsufficientShares();
IERC20(address(VAULT)).safeTransfer(msg.sender, shares);
```

**Refund accounting accepts consumption below the pre-call baseline** — `contracts/src/DmfZap.sol:188-196`

When the venue leaves inputAfter below inputBefore, consumed exceeds amountIn and unused becomes zero. There is no revert requiring preservation of the pre-call balance.

```solidity
if (tokenIn != address(RESERVE)) {
    uint256 inputAfter = input.balanceOf(address(this));
    uint256 consumed = inputBefore + amountIn - inputAfter;
    uint256 unused = amountIn > consumed ? amountIn - consumed : 0;
    if (unused > 0) input.safeTransfer(msg.sender, unused);
}
```

#### Reachability

Any zap caller can trigger the path once an allowed venue is also an ERC20/LP token, exposes a balance-consuming caller method, and the zap holds that token.

- **Attacker:** ordinary external zap caller

- **Entry point:** DmfZap.zapAndMint

- **Outcome:** appropriation of pre-existing zap token value

Preconditions:
- The owner previously allowed the multi-role venue.
- The zap has a pre-call balance of the venue/input token.
- The venue operation returns some reserve to the zap.

Existing controls:
- The reserve, vault, zap, and zero addresses cannot be venues.
- Transient allowances constrain conventional separate-role routers.

**Allowlist omits venue/token role separation** — `contracts/src/DmfZap.sol:101-115`

The owner cannot allowlist the reserve, vault, zap, or zero, but an ERC20/LP token may still be an allowed venue and later be selected as tokenIn.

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

**Caller calldata executes with zap identity** — `contracts/src/DmfZap.sol:147-173`

The ordinary caller selects tokenIn, an already allowed venue, and arbitrary calldata. The low-level call makes DmfZap the venue's msg.sender, granting methods based on caller-owned balances authority over the zap's holdings.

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
```

**Multi-role venue burns LP owned by its caller** — `contracts/src/TestGoldPool.sol:113-130`

When invoked through venue.call, msg.sender is DmfZap. The caller can request redemption of the newly supplied LP plus LP already held by the zap without relying on the transient allowance.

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

#### Severity

**Medium** — An ordinary zap caller can appropriate an entire pre-existing LP-token balance, but only after the owner allowlists a multi-role token/venue and such tokens are present in the zap. The demonstrated loss crosses users but is bounded to that configured venue/token balance.

Raise to High if a production allowlist contains a token/LP venue and the zap can hold material third-party balances; reduce only if an enforced invariant limits every allowed venue to a separate-role router and proves pre-call token balances cannot be consumed.

Impact assessment:
- **Level:** medium
- **Why:** The entire affected pre-call token balance can be consumed, but only for an unsafe allowed token/venue configuration.

Likelihood assessment:
- **Level:** low
- **Why:** The source permits and demonstrates the configuration, but an owner must allow it and a relevant prior balance must exist.

#### Remediation

Reject venue == tokenIn before approval or call. Independently snapshot inputAfter immediately after the venue call, revert if inputAfter \< inputBefore, and compute refundable input only from inputAfter - inputBefore capped at the caller's delivered amount. Keep transient allowance reset and reserve/share delta checks as separate controls.

Tests:
- Allowlist an ERC20 LP venue, donate LP to the zap, contribute one atom, and assert the call cannot reduce the donated baseline.
- Cover inputAfter below, equal to, and above inputBefore.
- Assert normal distinct-router swaps still refund only the current caller's unused input.

Preventive controls:
- Pin production venues to reviewed router addresses or a reviewed registry.
- Include routed arbitrary-calldata value flow in formal and stateful invariants.

<a id="finding-3"></a>

### [3] DeployZapOnly can publish and renounce an unseeded vault that remains vulnerable to first-buyer theft

| Field | Value |
| --- | --- |
| Severity | medium |
| Confidence | high |
| Confidence rationale | The two sibling scripts are directly comparable: one calls requireSeeded before broadcast, while DeployZapOnly has no seed read and defaults to irreversible renunciation after deployment. |
| Category | Deployment protection mechanism parity |
| CWE | CWE-693 |
| Affected lines | contracts/script/DeployZapOnly.s.sol:51-75, contracts/src/DeployGuards.sol:52-56, contracts/script/DeployZapMainnet.s.sol:61-86 |

#### Summary

The sibling mainnet launcher rejects vaults with fewer than 1,000 permanent dead shares, but DeployZapOnly checks only chain, vault presence, venue count, and venue code. It can deploy, allowlist, and renounce a zap against a fresh vault, making the profitable first-buyer ratchet reachable through a launch path that appears complete.

#### Root Cause

The permanent-tail requirement lives only in DeployZapMainnet instead of the shared guard. DeployZapOnly is also mainnet-capable but calls the weaker shared check, then deploys and renounces without proving the vault was seeded.

**Mainnet-capable launcher deploys and renounces without checking seed state** — `contracts/script/DeployZapOnly.s.sol:51-75`

This documented mainnet path can complete and irreversibly renounce venue curation without reading the vault's dead-address balance.

```solidity
function run() external returns (DmfZap zap) {
    address vault = vm.envAddress("VAULT");
    address[] memory venues = vm.envOr("VENUES", ",", new address[](0));
    bool renounce = vm.envOr("RENOUNCE", true);

    if (block.chainid == CELO_MAINNET) {
        DeployGuards.requireZapLaunch(block.chainid, vault, venues.length);
    }
    for (uint256 i = 0; i < venues.length; i++) {
        require(venues[i].code.length > 0, "venue is not a contract");
    }

    vm.startBroadcast();

    zap = new DmfZap(vault);

    for (uint256 i = 0; i < venues.length; i++) {
        zap.setVenue(venues[i], true);
    }

    if (renounce) zap.renounceOwnership();
    vm.stopBroadcast();
}
```

**Shared launch guard checks shape, not the permanent tail** — `contracts/src/DeployGuards.sol:52-56`

DeployZapOnly's only shared mainnet guard establishes chain and address shape but cannot verify the load-bearing seed state.

```solidity
function requireZapLaunch(uint256 chainId, address vault, uint256 venueCount) internal pure {
    require(chainId == CELO_MAINNET, "zap mainnet script: not Celo mainnet");
    require(vault != address(0), "VAULT is required");
    require(venueCount > 0, "VENUES must allowlist at least one router: a zap with no venue cannot buy");
}
```

**Sibling launcher requires 1,000 dead shares before broadcast** — `contracts/script/DeployZapMainnet.s.sol:61-86`

The sibling mainnet path treats the 1,000-share dead tail as mandatory and checks it before any broadcast; DeployZapOnly omits the same control.

```solidity
uint256 public constant MIN_DEAD_TAIL = 1_000;

function requireSeeded(address vaultAddress) public view {
    require(
        IERC20(vaultAddress).balanceOf(DEAD) >= MIN_DEAD_TAIL,
        "VAULT is not seeded: dead-address tail below MIN_DEAD_TAIL; seed it before the zap"
    );
}

function run() external returns (DmfZap zap) {
    address vaultAddress = vm.envAddress("VAULT");
    address zapOwner = vm.envOr("ZAP_OWNER", address(0));
    address[] memory venues = vm.envAddress("VENUES", ",");

    DeployGuards.requireZapLaunch(block.chainid, vaultAddress, venues.length);

    address reserve = IDmfVault(vaultAddress).asset();
    require(reserve != address(0), "VAULT does not answer asset(): is it a dmf vault?");
    requireSeeded(vaultAddress);
```

#### Validation

A fresh vault with dead-address balance zero satisfies DeployZapOnly's mainnet checks when a nonzero vault and at least one code-bearing venue are supplied. The same vault deterministically fails DeployZapMainnet.requireSeeded.

Validation method: Sibling launch-path source comparison

**Mainnet-capable launcher deploys and renounces without checking seed state** — `contracts/script/DeployZapOnly.s.sol:51-75`

This documented mainnet path can complete and irreversibly renounce venue curation without reading the vault's dead-address balance.

```solidity
function run() external returns (DmfZap zap) {
    address vault = vm.envAddress("VAULT");
    address[] memory venues = vm.envOr("VENUES", ",", new address[](0));
    bool renounce = vm.envOr("RENOUNCE", true);

    if (block.chainid == CELO_MAINNET) {
        DeployGuards.requireZapLaunch(block.chainid, vault, venues.length);
    }
    for (uint256 i = 0; i < venues.length; i++) {
        require(venues[i].code.length > 0, "venue is not a contract");
    }

    vm.startBroadcast();

    zap = new DmfZap(vault);

    for (uint256 i = 0; i < venues.length; i++) {
        zap.setVenue(venues[i], true);
    }

    if (renounce) zap.renounceOwnership();
    vm.stopBroadcast();
}
```

**Shared launch guard checks shape, not the permanent tail** — `contracts/src/DeployGuards.sol:52-56`

DeployZapOnly's only shared mainnet guard establishes chain and address shape but cannot verify the load-bearing seed state.

```solidity
function requireZapLaunch(uint256 chainId, address vault, uint256 venueCount) internal pure {
    require(chainId == CELO_MAINNET, "zap mainnet script: not Celo mainnet");
    require(vault != address(0), "VAULT is required");
    require(venueCount > 0, "VENUES must allowlist at least one router: a zap with no venue cannot buy");
}
```

**Sibling launcher requires 1,000 dead shares before broadcast** — `contracts/script/DeployZapMainnet.s.sol:61-86`

The sibling mainnet path treats the 1,000-share dead tail as mandatory and checks it before any broadcast; DeployZapOnly omits the same control.

```solidity
uint256 public constant MIN_DEAD_TAIL = 1_000;

function requireSeeded(address vaultAddress) public view {
    require(
        IERC20(vaultAddress).balanceOf(DEAD) >= MIN_DEAD_TAIL,
        "VAULT is not seeded: dead-address tail below MIN_DEAD_TAIL; seed it before the zap"
    );
}

function run() external returns (DmfZap zap) {
    address vaultAddress = vm.envAddress("VAULT");
    address zapOwner = vm.envOr("ZAP_OWNER", address(0));
    address[] memory venues = vm.envAddress("VENUES", ",");

    DeployGuards.requireZapLaunch(block.chainid, vaultAddress, venues.length);

    address reserve = IDmfVault(vaultAddress).asset();
    require(reserve != address(0), "VAULT does not answer asset(): is it a dmf vault?");
    requireSeeded(vaultAddress);
```

Assertions:
- DeployZapOnly reads no dead-address balance.
- Its default RENOUNCE=true can make the resulting allowlist immutable.
- The missing control is security-relevant because the validated first-buyer ratchet requires exactly the tail-free state.

Counterevidence and remaining uncertainty:
- The underlying vault is already permissionless before zap deployment, so this script is not the sole initial exposure.
- Operators who seed first or use DeployZapMainnet avoid the condition.
- A later seed can repair an untouched vault, and a new zap can replace a bad launch.

Limitations:
- No evidence establishes which launcher was used for any current live address.

#### Dataflow

fresh vault -\> weak shared launch guard -\> zap deploy/allowlist/renounce -\> attacker first-buy ratchet -\> later user deposit

- **Source:** operator-supplied fresh vault address accepted without seed validation

- **Sink:** public immutable zap pointing at the vulnerable tail-free vault

- **Outcome:** ordinary callers can exercise the first-buyer theft path against later users

**Mainnet-capable launcher deploys and renounces without checking seed state** — `contracts/script/DeployZapOnly.s.sol:51-75`

This documented mainnet path can complete and irreversibly renounce venue curation without reading the vault's dead-address balance.

```solidity
function run() external returns (DmfZap zap) {
    address vault = vm.envAddress("VAULT");
    address[] memory venues = vm.envOr("VENUES", ",", new address[](0));
    bool renounce = vm.envOr("RENOUNCE", true);

    if (block.chainid == CELO_MAINNET) {
        DeployGuards.requireZapLaunch(block.chainid, vault, venues.length);
    }
    for (uint256 i = 0; i < venues.length; i++) {
        require(venues[i].code.length > 0, "venue is not a contract");
    }

    vm.startBroadcast();

    zap = new DmfZap(vault);

    for (uint256 i = 0; i < venues.length; i++) {
        zap.setVenue(venues[i], true);
    }

    if (renounce) zap.renounceOwnership();
    vm.stopBroadcast();
}
```

**Sibling launcher requires 1,000 dead shares before broadcast** — `contracts/script/DeployZapMainnet.s.sol:61-86`

The sibling mainnet path treats the 1,000-share dead tail as mandatory and checks it before any broadcast; DeployZapOnly omits the same control.

```solidity
uint256 public constant MIN_DEAD_TAIL = 1_000;

function requireSeeded(address vaultAddress) public view {
    require(
        IERC20(vaultAddress).balanceOf(DEAD) >= MIN_DEAD_TAIL,
        "VAULT is not seeded: dead-address tail below MIN_DEAD_TAIL; seed it before the zap"
    );
}

function run() external returns (DmfZap zap) {
    address vaultAddress = vm.envAddress("VAULT");
    address zapOwner = vm.envOr("ZAP_OWNER", address(0));
    address[] memory venues = vm.envAddress("VENUES", ",");

    DeployGuards.requireZapLaunch(block.chainid, vaultAddress, venues.length);

    address reserve = IDmfVault(vaultAddress).asset();
    require(reserve != address(0), "VAULT does not answer asset(): is it a dmf vault?");
    requireSeeded(vaultAddress);
```

**Shared launch guard checks shape, not the permanent tail** — `contracts/src/DeployGuards.sol:52-56`

DeployZapOnly's only shared mainnet guard establishes chain and address shape but cannot verify the load-bearing seed state.

```solidity
function requireZapLaunch(uint256 chainId, address vault, uint256 venueCount) internal pure {
    require(chainId == CELO_MAINNET, "zap mainnet script: not Celo mainnet");
    require(vault != address(0), "VAULT is required");
    require(venueCount > 0, "VENUES must allowlist at least one router: a zap with no venue cannot buy");
}
```

#### Reachability

The operator needs only to use the documented launcher with an unseeded vault; after that, exploitation needs no privileged key.

- **Attacker:** ordinary external caller after launch

- **Entry point:** DeployZapOnly-created DmfZap and the underlying public vault

- **Outcome:** exposure of the profitable unseeded-vault state

Preconditions:
- The selected vault has fewer than the permanent dead-share minimum.
- The operator uses DeployZapOnly rather than the guarded sibling.
- The attacker acts before a legitimate seed is established.

Existing controls:
- DeployZapMainnet and SeedFloor implement the intended operational protection.

**Mainnet-capable launcher deploys and renounces without checking seed state** — `contracts/script/DeployZapOnly.s.sol:51-75`

This documented mainnet path can complete and irreversibly renounce venue curation without reading the vault's dead-address balance.

```solidity
function run() external returns (DmfZap zap) {
    address vault = vm.envAddress("VAULT");
    address[] memory venues = vm.envOr("VENUES", ",", new address[](0));
    bool renounce = vm.envOr("RENOUNCE", true);

    if (block.chainid == CELO_MAINNET) {
        DeployGuards.requireZapLaunch(block.chainid, vault, venues.length);
    }
    for (uint256 i = 0; i < venues.length; i++) {
        require(venues[i].code.length > 0, "venue is not a contract");
    }

    vm.startBroadcast();

    zap = new DmfZap(vault);

    for (uint256 i = 0; i < venues.length; i++) {
        zap.setVenue(venues[i], true);
    }

    if (renounce) zap.renounceOwnership();
    vm.stopBroadcast();
}
```

**Sibling launcher requires 1,000 dead shares before broadcast** — `contracts/script/DeployZapMainnet.s.sol:61-86`

The sibling mainnet path treats the 1,000-share dead tail as mandatory and checks it before any broadcast; DeployZapOnly omits the same control.

```solidity
uint256 public constant MIN_DEAD_TAIL = 1_000;

function requireSeeded(address vaultAddress) public view {
    require(
        IERC20(vaultAddress).balanceOf(DEAD) >= MIN_DEAD_TAIL,
        "VAULT is not seeded: dead-address tail below MIN_DEAD_TAIL; seed it before the zap"
    );
}

function run() external returns (DmfZap zap) {
    address vaultAddress = vm.envAddress("VAULT");
    address zapOwner = vm.envOr("ZAP_OWNER", address(0));
    address[] memory venues = vm.envAddress("VENUES", ",");

    DeployGuards.requireZapLaunch(block.chainid, vaultAddress, venues.length);

    address reserve = IDmfVault(vaultAddress).asset();
    require(reserve != address(0), "VAULT does not answer asset(): is it a dmf vault?");
    requireSeeded(vaultAddress);
```

#### Severity

**Medium** — The omission does not itself move funds and an operator must select an unseeded vault, but it removes the repository's load-bearing compensating control from a documented mainnet launch path. Once launched, an ordinary caller can establish the demonstrated cross-user theft state before later users route deposits.

Raise if DeployZapOnly is used as the authoritative production launch/release path for fresh vaults; reduce to informational only if an independent, non-bypassable gate proves the same permanent dead-share threshold before any public vault or zap interaction.

Impact assessment:
- **Level:** medium
- **Why:** The omission enables the separate High-severity fund-allocation exploit but requires an unsafe operator-selected prestate.

Likelihood assessment:
- **Level:** medium
- **Why:** DeployZapOnly is documented and defaults to renunciation, but normal operators may seed before launch.

#### Remediation

Move MIN\_DEAD\_TAIL and the dead-address balance check into a shared DeployGuards view function and call it from every chain-42220 launcher before startBroadcast. Add DeployZapOnly tests proving fresh and 999-share-tail vaults revert and exactly 1,000 passes. Treat this only as defense in depth: new vault generations should establish the permanent floor atomically in contract initialization.

Tests:
- DeployZapOnly must reject a fresh vault on chain 42220.
- DeployZapOnly must reject a vault with 999 dead shares and accept exactly 1,000.
- Every mainnet zap launcher must share the same seeded-vault guard.

Preventive controls:
- Use one shared launch policy for all mainnet deployment scripts.
- Release gates should verify the permanent floor before publishing any vault or zap address.
