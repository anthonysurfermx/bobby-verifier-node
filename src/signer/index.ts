// ============================================================
// EIP-712 signer for VerificationDecision.
// Mirrors the VERIFY_TYPEHASH in BobbyIntentEscrow.sol so decisions
// are verifiable in the same way Bobby's keeper does today.
//
// STATUS: stub. Day 4 milestone.
// ============================================================

import type { Hex } from 'viem';

export interface VerifyTypedData {
  intentHash: Hex;
  approved: boolean;
  reasonHash: Hex;
  deadline: bigint;
}

export interface SignedDecision {
  decision: VerifyTypedData;
  signature: Hex;
  signer: Hex; // address that signed
  domain: {
    name: string;
    version: string;
    chainId: number;
    verifyingContract: Hex; // the BobbyIntentEscrow address (for cross-verification)
  };
}

// TODO(day-4): implement using viem's signTypedData with the verifier private key.
// Keep type names exactly matching Solidity TYPEHASH for binary-compat sigs.
