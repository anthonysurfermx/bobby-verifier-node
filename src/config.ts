// ============================================================
// Config loader — reads .env, validates required vars,
// returns a typed config object. Fails fast on missing secrets.
// ============================================================

import { privateKeyToAccount } from 'viem/accounts';
import type { Address, Hex } from 'viem';

export interface VerifierConfig {
  verifierPrivateKey: Hex;
  verifierAddress: Address;
  xLayerRpcUrl: string;
  xLayerChainId: number;
  axlNodeId?: string;
  axlBootstrapPeers: string[];
  easContractAddress?: Address;
  easSchemaUidVerification?: Hex;
  bobbyApiBase: string;
  bobbyProtocolEscrowAddress?: Address;
  maxSizeUsd: bigint;
  maxSlippageBps: number;
  allowedChainIds: number[];
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function optional(name: string): string | undefined {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

export function loadConfig(): VerifierConfig {
  const privateKey = required('VERIFIER_PRIVATE_KEY') as Hex;
  if (!privateKey.startsWith('0x') || privateKey.length !== 66) {
    throw new Error('VERIFIER_PRIVATE_KEY must be 0x-prefixed 32 bytes');
  }

  const account = privateKeyToAccount(privateKey);

  return {
    verifierPrivateKey: privateKey,
    verifierAddress: account.address,
    xLayerRpcUrl: process.env.XLAYER_RPC_URL ?? 'https://rpc.xlayer.tech',
    xLayerChainId: Number(process.env.XLAYER_CHAIN_ID ?? '196'),
    axlNodeId: optional('AXL_NODE_ID'),
    axlBootstrapPeers: (process.env.AXL_BOOTSTRAP_PEERS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    easContractAddress: optional('EAS_CONTRACT_ADDRESS') as Address | undefined,
    easSchemaUidVerification: optional('EAS_SCHEMA_UID_VERIFICATION') as Hex | undefined,
    bobbyApiBase: process.env.BOBBY_API_BASE ?? 'https://bobbyprotocol.xyz/api',
    bobbyProtocolEscrowAddress: optional('BOBBY_PROTOCOL_ESCROW_ADDRESS') as Address | undefined,
    maxSizeUsd: BigInt(process.env.MAX_SIZE_USD ?? '5000000') * 10n ** 18n,
    maxSlippageBps: Number(process.env.MAX_SLIPPAGE_BPS ?? '2000'),
    allowedChainIds: (process.env.ALLOWED_CHAIN_IDS ?? '196')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n)),
    logLevel: (process.env.LOG_LEVEL ?? 'info') as VerifierConfig['logLevel'],
  };
}
