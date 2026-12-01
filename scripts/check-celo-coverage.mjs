#!/usr/bin/env node
/**
 * Celo coverage gate.
 *
 * validate-knowledge.mjs checks frontmatter and relative links. This checks the one thing that kept going wrong:
 * a document that describes the product as if Base were the whole of it.
 *
 * Run it beside the validator. It fails the build, so an edit cannot quietly re-introduce Base-only wording.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const errors = [];
const warnings = [];

/** Documents that describe the product and must state both deployments. */
const MUST_MENTION_CELO = [
  "overview/architecture.md",
  "overview/key-concepts.md",
  "overview/roadmap.md",
  "overview/transparency.md",
  "overview/what-dmf-is-and-is-not.md",
  "overview/white-paper.md",
  "protocol/smart-contracts.md",
  "protocol/invariants.md",
  "protocol/fee-mechanism.md",
  "protocol/addresses.md",
  "education/how-to-use-dmf.md",
  "education/how-to-verify-backing.md",
  "education/understanding-fees.md",
  "guides/for-developers.md",
  "guides/for-users.md",
  "guides/deployment.md",
  "security/audit-summary.md",
  "security/certora-verification.md",
  "security/invariants-testing.md",
  "security/threat-model.md",
  "security/testing-approach.md",
  "agents/ai-assistant-guide.md",
  "agents/agent-api-quickstart.md",
  "agents/bot-integration-guide.md",
  "agents/prompts/fee-explanation.md",
  "agents/prompts/security-guidelines.md",
  "agents/webmcp-tool-catalog.md",
  "reference/chain-config.md",
  "reference/comparison/backed-token-models.md",
];

/** Addresses that are the whole of their chain's truth, with the label each line must carry. */
const ADDRESSES = [
  { addr: "0x3a6f90b8517ff16b7a8c368f05f38bb03afd4aa7", chain: /Base|8453/i, label: "Base dmfUSD" },
  { addr: "0xcD9Ec61ddcF49510865751F4228b2F78B04EaaEf", chain: /Celo|42220|XAUt0|dmfGOLD/i, label: "Celo dmfGOLD" },
  { addr: "0x332df3474c68353cbE1eCa57D5418B34cbBC17F0", chain: /Celo|42220|USDT/i, label: "Celo dmfUSD" },
  { addr: "0x4e9136906265175d0f8167F7f2Ee92Ea4EE1Aa9e", chain: /Celo|42220|DmfZap|XAUt0/i, label: "DmfZap" },
  { addr: "0xaf37E8B6C9ED7f6318979f56Fc287d76c30847ff", chain: /Celo|42220|XAUt0/i, label: "XAUt0" },
  { addr: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e", chain: /Celo|42220|USDT/i, label: "Celo USDT" },
];

/** Anything else shaped like an address is only allowed with a reason, so typos surface. */
const ALLOWED_OTHER = new Set([
  "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // Base USDC
  "0x775B9ddcDB777b6A79aD0B2FdeEd7f33a2ae4568", // Celo owner
  "0x7C5F7c1735abc99e999684d97b9e0d77b662efe8", // Celo deployment sender
  "0x1234567890abcdef1234567890abcdef12345678", // obvious placeholder in an example
  "0x9D32eaF6a0dFCD89bBD18B3F8c90fE5936535736", // research draft, pre-dates the ledger
  "0x7737a61b52aD6fc02662A3cC79C57FeBFB089a2E", // research draft, pre-dates the ledger
]);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

const files = walk(ROOT);

// 1. Coverage: a product document that never mentions Celo is a Base-only document.
for (const rel of MUST_MENTION_CELO) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    errors.push(`${rel}: listed as a product document but missing`);
    continue;
  }
  if (!/\bCelo\b/.test(fs.readFileSync(full, "utf-8"))) {
    errors.push(`${rel}: describes the product but never mentions Celo — add the Celo deployment or remove it from the list`);
  }
}

const HISTORICAL = /^(research|meta)\//;
const TIER1 = /^agents\/(AGENTS|CLAUDE)\.md$/;

for (const full of files) {
  const rel = path.relative(ROOT, full);
  const historical = HISTORICAL.test(rel);
  if (TIER1.test(rel)) continue;
  const lines = fs.readFileSync(full, "utf-8").split(/\r?\n/);

  // a document whose title names a chain is chain-scoped throughout
  const scope = (fs.readFileSync(full, "utf-8").match(/^title:\s*"?([^"\n]*)"?/m) ?? [, ""])[1] + " " + rel;
  let heading = "";
  lines.forEach((line, i) => {
    const h = line.match(/^#{1,3}\s+(.*)$/);
    if (h) heading = h[1];
    const context = lines.slice(Math.max(0, i - 4), i + 4).join(" ");

    // 2. A chain-specific address on a line (or in a section) that never names its chain.
    for (const { addr, chain, label } of ADDRESSES) {
      if (historical) continue;
      const labelled = chain.test(line) || chain.test(heading) || chain.test(context) || chain.test(scope);
      if (line.includes(addr) && !labelled) {
        errors.push(`${rel}:${i + 1}: ${label} address on a line that does not name the chain`);
      }
    }

    // 3. Caps in dollars. The same cap is a different number of units on each deployment.
    if (!historical && !/test_/.test(line) && /\bcapped at \$|\(capped at \$|\$20 (cap|maximum)|max(imum)? (of )?\$20/i.test(line)) {
      errors.push(`${rel}:${i + 1}: fee cap stated in dollars — state it in the reserve (USDC, USDT, XAUt0)`);
    }

    // 4. An address nobody can account for.
    for (const found of line.match(/0x[0-9a-fA-F]{40}/g) ?? []) {
      if (ALLOWED_OTHER.has(found)) continue;
      if (ADDRESSES.some((a) => a.addr === found)) continue;
      warnings.push(`${rel}:${i + 1}: address ${found} is not in the ledger`);
    }
  });
}

for (const w of new Set(warnings)) console.warn(`  ⚠ ${w}`);

if (errors.length) {
  console.error(`\n✗ ${errors.length} Celo coverage error(s):`);
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log(`\n✓ Celo coverage: ${MUST_MENTION_CELO.length} product documents mention Celo, no dollar caps, address lines labelled`);
