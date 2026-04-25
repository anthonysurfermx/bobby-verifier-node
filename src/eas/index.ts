// ============================================================
// EAS (Ethereum Attestation Service) publisher.
//
// On approved verifications, publish an attestation on X Layer
// so any indexer / agent / human can audit:
//   - which intent
//   - which trader
//   - which symbol
//   - approved/rejected
//   - reasonCode + verifier address
//
// STATUS: stub. Day 7 milestone.
// EAS schema UID will be registered manually first, then set in env.
// ============================================================

import type { VerifierConfig } from '../config.js';
import type { SignedDecision } from '../signer/index.js';

export async function publishAttestation(
  _config: VerifierConfig,
  _decision: SignedDecision
): Promise<{ attestationUid: string } | null> {
  // TODO(day-7):
  //   1. Build EAS payload matching schema UID
  //   2. Sign + send tx via viem.walletClient.writeContract
  //   3. Return attestation UID
  //
  // Returning null for now means "not published" — caller decides.
  return null;
}
