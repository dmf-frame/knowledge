# DMF Knowledge Base

## Digital Monetary Framework — Fully-Backed Digital Currency

Welcome to the official Knowledge Base (KB) for the **Digital Monetary Framework (DMF)**. DMF is deployed on Base and on Celo. The deployments are separate, the reserves are separate, and a balance does not move between them inside either app.

On Base, DMF issues **dmfUSD**, a fully-backed, non-custodial digital token. Every Base dmfUSD in circulation is fully backed by USDC held transparently in an immutable smart contract, with no peg, no debt, and backing that grows over time as protocol fees accumulate. No lending, no leverage, no admin mint, freeze, or pause. On the Base contract the only remaining owner power is setting the two operations-fee recipients.

On Celo, DMF issues **dmfGOLD** (backed by XAUt0) and a separate **dmfUSD** (backed by USDT). See [Celo and MiniPay](overview/celo-and-minipay.md).

This KB is the authoritative reference for understanding how DMF works, how to use it, and how to verify its integrity.

---

## Official Links

| Resource | URL |
|----------|-----|
| **Website** | [https://dmfam.org](https://dmfam.org) |
| **Swap & Bridge** (external service, not operated by DMF) | [https://bridge.blockchainbridge.ai/](https://bridge.blockchainbridge.ai/) |
| **Knowledge Base** | [https://github.com/dmf-frame/knowledge](https://github.com/dmf-frame/knowledge) |

---

## Directory

| Section | Path | Description |
|---|---|---|
| **Overview** | `overview/` | High-level explanations of DMF concepts, architecture, and roadmap |
| **Education** | `education/` | User guides, verification instructions, fee explanations, and glossary |
| **Home** | `index.md` | Full file-by-file directory of every document in the KB |
| **AI Index** | `llms.txt` | Plain-text URL index for LLM crawlers |
| **Contributing** | `CONTRIBUTING.md` | How to contribute to this knowledge base |

## Quick Links

- [What DMF is, and what it is not](overview/what-dmf-is-and-is-not.md) — what the contracts do, and what they do not
- [Key Concepts](overview/key-concepts.md) — Understand buy, refund, backing, and more
- [Architecture](overview/architecture.md) — Smart contract and system design
- [How to Use DMF](education/how-to-use-dmf.md) — End-user step-by-step guide
- [How to Verify Backing](education/how-to-verify-backing.md) — Verify full USDC backing on-chain
- [Glossary](education/glossary.md) — Definitions of all DMF terms

## License

All content in this Knowledge Base is provided under the MIT License. See the LICENSE file for details.
