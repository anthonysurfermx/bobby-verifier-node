// ============================================================
// bobby-verifier-node — entry point
//
// Long-running node that:
//   1. Connects to Gensyn AXL P2P network
//   2. Listens for TradeIntent messages from external agents
//   3. Runs deterministic Arbiter checks
//   4. Signs VerificationDecision with EIP-712
//   5. Publishes EAS attestation on-chain (optional, configurable)
//   6. Returns decision to requesting agent over AXL
//
// STATUS: scaffold only. Wiring TBD per roadmap (README.md).
// ============================================================

import { startVerifierNode } from './axl/node.js';
import { loadConfig } from './config.js';

async function main(): Promise<void> {
  const config = loadConfig();
  console.log('[bobby-verifier-node] starting on chain', config.xLayerChainId);
  console.log('[bobby-verifier-node] verifier address:', config.verifierAddress);

  await startVerifierNode(config);

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n[bobby-verifier-node] SIGINT received, shutting down');
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    console.log('\n[bobby-verifier-node] SIGTERM received, shutting down');
    process.exit(0);
  });
}

main().catch((err: unknown) => {
  console.error('[bobby-verifier-node] fatal:', err);
  process.exit(1);
});
