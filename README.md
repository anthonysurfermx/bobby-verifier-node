# Bobby Verifier Node

> **Agents promise. Bobby verifies. Keepers execute.**

Standalone verification node for AI agent trade intents on OKX X Layer. An external agent sends a `TradeIntent` over a P2P channel, this node verifies the intent matches its stated thesis (chain, symbol, direction, size, slippage, nonce, expiry), signs a `VerificationDecision`, and optionally publishes an attestation on-chain.

> Reference implementation built around [Bobby Protocol](https://github.com/anthonysurfermx/Bobby-Agent-Trader)'s Arbiter logic. Submission target: [ETHGlobal OpenAgents 2026](https://ethglobal.com/events/openagents) — Gensyn AXL primary, KeeperHub secondary.

## Status

🟡 **Scaffold only — 2026-04-25.** Architecture sketched, structure created, no logic implemented yet. See [Roadmap](#roadmap).

## Why

Any AI agent can claim it trades well. Most can't be independently verified. Bobby Verifier Node lets external agents call a deterministic Arbiter before they execute — and lets keepers / users / indexers refuse to trust agents whose intents don't match their stated rules.

## Architecture

```
                  ┌────────────────────────────┐
                  │    External AI Agent       │
                  │  (Node.js / LangChain /    │
                  │   Vercel AI SDK / etc.)    │
                  └──────────┬─────────────────┘
                             │  TradeIntent (EIP-712 typed data)
                             │  via Gensyn AXL (P2P)
                             ▼
              ┌──────────────────────────────────┐
              │     bobby-verifier-node          │
              │                                  │
              │  ┌────────────────────────────┐  │
              │  │ AXL Adapter                │  │
              │  │ (long-running peer)        │  │
              │  └─────────┬──────────────────┘  │
              │            ▼                      │
              │  ┌────────────────────────────┐  │
              │  │ Arbiter Module              │  │
              │  │ (chain-id, symbol allow,    │  │
              │  │  size cap, slippage bound,  │  │
              │  │  thesis hash, nonce/expiry) │  │
              │  └─────────┬──────────────────┘  │
              │            │                      │
              │  ┌─────────▼──────────────────┐  │
              │  │ EIP-712 Signer             │  │
              │  │ (verifier-only key, NOT    │  │
              │  │  Bobby's prod CIO/Arbiter) │  │
              │  └─────────┬──────────────────┘  │
              │            │                      │
              │  ┌─────────▼──────────────────┐  │
              │  │ EAS Attestation Publisher  │  │
              │  │ (X Layer chain 196)        │  │
              │  └────────────────────────────┘  │
              └────────────┬─────────────────────┘
                           │ VerificationDecision (signed)
                           │ + on-chain attestation event
                           ▼
              ┌──────────────────────────────────┐
              │  Requesting Agent / Keeper       │
              │  reads decision, executes (or    │
              │  aborts) trade                   │
              └──────────────────────────────────┘
```

## Verification rules (Arbiter)

The Arbiter checks every intent against deterministic rules before signing:

| Rule | Description |
|---|---|
| `chainId == 196` | X Layer mainnet only |
| `direction ∈ {long, short}` | Single bit |
| `0 < sizeUsd ≤ MAX_SIZE_USD` | Bounded notional |
| `0 < slippageMaxBps ≤ 2000` | Hard 20% ceiling |
| `treasury != address(0)` | Non-null treasury |
| `nonce` unused for signer | Replay protection |
| `expiresAt > now()` | Not expired |
| `intentHash == keccak256(canonical fields)` | Hash binding |
| `thesis hash` matches off-chain debate context | Optional, for Bobby Protocol integrations |

Rules ported from [Bobby Protocol's `BobbyIntentEscrow.sol`](https://github.com/anthonysurfermx/Bobby-Agent-Trader/blob/main/contracts/src/BobbyIntentEscrow.sol).

## Plug-into Bobby Protocol

This node is designed to be **independent** but **interoperable** with Bobby Protocol V3:

- **Standalone**: any external agent can submit intents over AXL and get a signed verdict. No Bobby Protocol dependency at runtime.
- **Interoperable**: when invoked from a Bobby Protocol cycle, the verifier reads from `bobbyprotocol.xyz/api/track-record` for historical context and writes attestations to the same EAS schema Bobby uses.

## Repo layout (planned)

```
bobby-verifier-node/
├── src/
│   ├── axl/                # Gensyn AXL adapter (P2P transport)
│   ├── arbiter/            # Deterministic verification rules
│   ├── signer/             # EIP-712 signing of decisions
│   ├── eas/                # On-chain attestation publisher
│   ├── mcp/                # MCP server façade (KeeperHub)
│   └── index.ts            # Entry point: long-running node
├── test/                   # vitest unit tests
├── docs/
│   └── ARCHITECTURE.md     # Detailed design doc
├── .env.example            # NO secrets ever committed
├── package.json
├── tsconfig.json
└── README.md
```

## Roadmap (12-day async sprint, 2026-04-24 to 2026-05-06)

| Day | Milestone | Status |
|---|---|---|
| 1-2 | Repo scaffold + AXL SDK signup + README v0 | 🟡 In progress |
| 3 | Arbiter module: port deterministic rules from Bobby V3 | ⏳ Pending |
| 4 | EIP-712 signer + verification roundtrip (local, no AXL) | ⏳ |
| 5 | Connect Arbiter to AXL messaging (real network) | ⏳ |
| 6 | TradeIntent → VerificationDecision roundtrip over AXL | ⏳ |
| 7 | EAS attestation publisher on X Layer testnet | ⏳ |
| **🔴 8** | **HARD CHECKPOINT — demo running end-to-end** | ⏳ |
| 9 | KeeperHub MCP integration (stretch) | ⏳ |
| 10 | Demo video script + recording (3 min) | ⏳ |
| 11 | README polish + FEEDBACK.md (KeeperHub track) | ⏳ |
| 12 | Submit to OpenAgents | ⏳ |

If day 8 demo is not running, **the project is killed** rather than shipped half-baked. (See [bobby-verifier-node-brief.md](https://github.com/anthonysurfermx/Bobby-Agent-Trader/blob/main/.ai/briefs/openagents/bobby-verifier-node-brief.md) for full plan.)

## Sponsor targets (OpenAgents)

| Sponsor | Prize | Fit |
|---|---|---|
| **Gensyn AXL** | $5k + Gensyn Fund grant fast-track | 🎯 Primary — P2P agent comm with working examples |
| **KeeperHub** | $4.5k | ✅ Secondary — MCP/CLI execution layer with audit trail |
| 0G / Uniswap / iNFT / ENS | $20k+ combined | ❌ Out of scope — would distract from primary |

## Environment variables

Copy these to a local `.env` file (never commit). All values are placeholders until the corresponding day's milestone is hit.

```sh
# Verifier identity (dedicated wallet, NOT Bobby's prod CIO/Arbiter key)
VERIFIER_PRIVATE_KEY=0x...

# X Layer RPC
XLAYER_RPC_URL=https://rpc.xlayer.tech
XLAYER_CHAIN_ID=196

# Gensyn AXL (set after SDK signup, day 1-2)
AXL_NODE_ID=
AXL_BOOTSTRAP_PEERS=

# EAS on X Layer (set after schema registration, day 7)
EAS_CONTRACT_ADDRESS=
EAS_SCHEMA_UID_VERIFICATION=

# Bobby Protocol API (read-only, optional)
BOBBY_API_BASE=https://bobbyprotocol.xyz/api
BOBBY_PROTOCOL_ESCROW_ADDRESS=

# Verifier policy (defaults shown)
MAX_SIZE_USD=5000000
MAX_SLIPPAGE_BPS=2000
ALLOWED_CHAIN_IDS=196

LOG_LEVEL=info
```

Generate a fresh verifier private key with `cast wallet new` (foundry) or any EVM key gen. **This wallet must be dedicated to the verifier — do NOT reuse Bobby Protocol's CIO, Arbiter, Keeper, or Resolver keys.**

## License

MIT — same as Bobby Protocol.

## Authors

- [@anthonysurfermx](https://github.com/anthonysurfermx) — builder
- Tri-LLM strategic input: Codex (GPT-5.5), Gemini 3.1, Claude Opus 4.7

## Links

- Bobby Protocol main: https://bobbyprotocol.xyz
- Bobby Protocol code: https://github.com/anthonysurfermx/Bobby-Agent-Trader
- Twitter: [@bobbyprotocol](https://twitter.com/bobbyprotocol)
