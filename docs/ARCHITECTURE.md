# Bobby Verifier Node — Architecture

> Detailed design doc. The README has the elevator pitch + roadmap; this is for engineers integrating against (or contributing to) the node.

## 1. Mission

Single responsibility: **verify that an AI agent's trade intent matches deterministic policy before any execution happens, and produce a signed, reusable verdict.**

The node does not:
- Execute trades.
- Broadcast on-chain transactions for the trade itself.
- Call LLMs (verification is deterministic).
- Hold user funds.
- Interpret thesis text — only its hash.

## 2. Trust model

Roles in the verification flow:

| Role | What they do | Who runs it |
|---|---|---|
| Requesting agent | Constructs a `TradeIntent`, sends to verifier(s) | Any third-party AI agent |
| **Verifier (this node)** | Runs Arbiter rules, signs `VerificationDecision`, optionally attests on-chain | Independent operators (Anthony first; community later) |
| Keeper / executor | Reads decision, executes trade if approved | Whoever is running the trading agent |
| Audience (humans, indexers) | Reads on-chain attestations to assess track record | Public |

**Trust boundary**: the Verifier's identity is its EVM key + EAS attestation history. A keeper or user CAN choose to trust a specific verifier (e.g. `0xBOBBY...`) or require N-of-M signatures from a quorum. This node does not impose a quorum — it produces signed decisions; consumers compose them.

## 3. Message types

### `TradeIntentRequest` (incoming)
```ts
{
  type: 'TradeIntentRequest',
  intent: TradeIntent,        // see src/arbiter/index.ts
  intentHash: Hex,             // canonical hash, will be re-derived and asserted
  requesterPublicKey: Hex,     // optional — for response routing
}
```

### `VerificationDecision` (outgoing)
```ts
{
  type: 'VerificationDecision',
  decision: VerifyTypedData,   // intentHash, approved, reasonHash, deadline
  reasonCode: ReasonCode,      // 0=OK, 1=BadChain, 2=BadDirection, ... (UX layer)
  signature: Hex,              // EIP-712 by verifier key
  attestationUid?: Hex,        // EAS UID if published on-chain
  verifier: Address,           // verifier's EVM address
}
```

The `VerificationDecision` is binary-compatible with the `VerificationDecision` struct that `BobbyIntentEscrow.executeIntent` expects, by design. A keeper can use the same signature to drive Bobby Protocol's escrow if the intent targets X Layer.

## 4. Arbiter rules (deterministic)

All checks run synchronously, no I/O except the optional `isNonceUsed` callback. Source of truth is `BobbyIntentEscrow.sol` — this node ports the rules to TS.

| # | Rule | Failure code |
|---|---|---|
| 1 | `chainId ∈ allowedChainIds` (default `[196]`) | `BadChain` |
| 2 | `direction ∈ {0, 1}` | `BadDirection` |
| 3 | `0 < sizeUsd ≤ maxSizeUsd` | `BadSize` |
| 4 | `0 < slippageMaxBps ≤ maxSlippageBps` (≤ 2000 = 20%) | `BadSlippage` |
| 5 | `treasury ≠ address(0)` | `BadTreasury` |
| 6 | `expiresAt > now()` | `Expired` |
| 7 | `nonce` not used by signer (optional registry) | `NonceUsed` |
| 8 | (future) thesis hash matches off-chain debate context | `ThesisMismatch` |

Adding rule 8 is a Bobby Protocol-specific extension. Generic verifiers skip it.

## 5. Concurrency

The node is single-process for V0:
- AXL message loop = 1 main loop.
- Arbiter calls = inline, microsecond range, no I/O on critical path.
- EAS publish = optional, fire-and-forget after returning the decision to the requester.

For higher throughput later: split AXL listener and EAS publisher into separate processes connected by a queue.

## 6. Failure modes

| Mode | What we do |
|---|---|
| Malformed intent (bad JSON, missing fields) | Return signed rejection with `reasonCode: Unknown` + log |
| Unknown chain | `BadChain` rejection |
| Verifier key not found | Crash on startup (fail-fast) |
| AXL disconnect | Reconnect with exponential backoff |
| EAS publish fails | Decision still returned over AXL; `attestationUid: null`; log error |

## 7. Why standalone, not a Bobby Protocol module

Two reasons:

1. **Distribution**: this is the path for OUR agents to verify with Bobby AND for external agents to verify with us. Coupling it to Bobby Protocol's main repo would force consumers to pull our entire stack.
2. **Hackathon submission**: ETHGlobal OpenAgents requires a self-contained submission. A standalone repo with its own README, license, and demo is the right format.

The node is **interoperable** with Bobby Protocol — same EIP-712 typehashes, same EAS schema (when finalized), same X Layer chain. It just lives in its own deployable.

## 8. Future work

- N-of-M verifier quorum (network of independent verifiers, decision is the majority signature)
- ZK-attested intents (prove that an intent matches a debate without revealing the debate)
- Subscription/payment via x402 for premium verification (KeeperHub track)
- Slashing / staking for misbehaving verifiers (P2)
