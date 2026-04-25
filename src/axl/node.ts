// ============================================================
// AXL adapter — Gensyn Agent eXchange Layer P2P transport.
//
// STATUS: stub. Awaiting AXL SDK package selection (Day 1-2 milestone).
// Once SDK is identified, this module:
//   - Initializes AXL node with verifier identity
//   - Subscribes to incoming TradeIntent messages
//   - Routes them to the Arbiter
//   - Returns VerificationDecision back to requesting peer
// ============================================================

import type { VerifierConfig } from '../config.js';

export async function startVerifierNode(config: VerifierConfig): Promise<void> {
  console.log('[axl] (stub) would start AXL node with', {
    nodeId: config.axlNodeId,
    bootstrapPeers: config.axlBootstrapPeers.length,
  });

  // TODO(day-2): once we have @gensyn/axl-sdk or equivalent,
  // wire the message loop here:
  //
  //   const node = await AXL.init({
  //     nodeId: config.axlNodeId,
  //     bootstrap: config.axlBootstrapPeers,
  //     identity: { address: config.verifierAddress },
  //   });
  //
  //   node.on('message', async (peerId, message) => {
  //     if (message.type === 'TradeIntentRequest') {
  //       const decision = await arbiter.verify(message.intent);
  //       const signed = await signer.sign(decision);
  //       await node.send(peerId, { type: 'VerificationDecision', signed });
  //     }
  //   });

  // For now: keep the process alive so build/dev runs don't exit immediately.
  await new Promise(() => {
    /* never resolves — held by SIGINT/SIGTERM */
  });
}
