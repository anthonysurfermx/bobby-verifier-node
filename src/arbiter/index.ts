// ============================================================
// Arbiter — deterministic verification rules.
// Ported (will be) from Bobby Protocol V3:
//   contracts/src/BobbyIntentEscrow.sol  executeIntent() bounds.
//
// STATUS: stub. Day 3 milestone — port the rules from Solidity to TS.
// ============================================================

import type { Hex, Address } from 'viem';

/** Trade direction encoded as a single bit (matches BobbyIntentEscrow). */
export const Direction = { Long: 0, Short: 1 } as const;
export type Direction = (typeof Direction)[keyof typeof Direction];

export interface TradeIntent {
  debateHash: Hex;
  trader: Address;
  symbol: string;
  direction: Direction;
  sizeUsd: bigint;
  entryRef: bigint;
  slippageMaxBps: number;
  treasury: Address;
  nonce: bigint;
  expiresAt: bigint;
}

export interface VerificationDecision {
  intentHash: Hex;
  approved: boolean;
  reasonHash: Hex;
  deadline: bigint;
  /** Canonical reason code for UX layers (see ReasonCode). */
  reasonCode: ReasonCode;
}

export const ReasonCode = {
  OK: 0,
  BadChain: 1,
  BadDirection: 2,
  BadSize: 3,
  BadSlippage: 4,
  BadTreasury: 5,
  Expired: 6,
  NonceUsed: 7,
  ThesisMismatch: 8,
  Unknown: 99,
} as const;
export type ReasonCode = (typeof ReasonCode)[keyof typeof ReasonCode];

export interface ArbiterPolicy {
  allowedChainIds: number[];
  maxSizeUsd: bigint;
  maxSlippageBps: number;
  /** Optional registry of used nonces, keyed by signer address. */
  isNonceUsed?: (signer: Address, nonce: bigint) => Promise<boolean>;
}

/**
 * Deterministic verification — no LLM, no off-chain calls beyond nonce lookup.
 * Returns approval + reason code; caller signs the VerificationDecision.
 */
export async function verifyIntent(
  intent: TradeIntent,
  policy: ArbiterPolicy,
  context: { chainId: number; signer: Address; now: bigint }
): Promise<{ approved: boolean; reasonCode: ReasonCode }> {
  // TODO(day-3): port the full rule set from BobbyIntentEscrow.sol.
  // For now: skeleton that demonstrates structure.

  if (!policy.allowedChainIds.includes(context.chainId)) {
    return { approved: false, reasonCode: ReasonCode.BadChain };
  }

  if (intent.direction !== Direction.Long && intent.direction !== Direction.Short) {
    return { approved: false, reasonCode: ReasonCode.BadDirection };
  }

  if (intent.sizeUsd === 0n || intent.sizeUsd > policy.maxSizeUsd) {
    return { approved: false, reasonCode: ReasonCode.BadSize };
  }

  if (intent.slippageMaxBps === 0 || intent.slippageMaxBps > policy.maxSlippageBps) {
    return { approved: false, reasonCode: ReasonCode.BadSlippage };
  }

  if (intent.treasury === '0x0000000000000000000000000000000000000000') {
    return { approved: false, reasonCode: ReasonCode.BadTreasury };
  }

  if (intent.expiresAt <= context.now) {
    return { approved: false, reasonCode: ReasonCode.Expired };
  }

  if (policy.isNonceUsed) {
    const used = await policy.isNonceUsed(context.signer, intent.nonce);
    if (used) return { approved: false, reasonCode: ReasonCode.NonceUsed };
  }

  return { approved: true, reasonCode: ReasonCode.OK };
}
