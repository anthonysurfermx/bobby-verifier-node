// ============================================================
// MCP server façade — exposes verifier as an MCP tool so KeeperHub /
// other agent frameworks can discover and consume it.
//
// STATUS: stub. Day 9 (stretch) milestone.
// Will use @modelcontextprotocol/sdk once SDK selection is finalized.
// ============================================================

// TODO(day-9): expose as MCP server with one tool:
//
//   tool: bobby_verify_intent
//   input: { intent: TradeIntent }
//   output: { approved, reasonCode, signedDecision }
//
// Run alongside the AXL listener so the same Arbiter logic backs both
// interfaces (P2P over AXL + RPC over MCP).

export {};
