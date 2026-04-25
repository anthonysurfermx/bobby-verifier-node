import { describe, it, expect } from 'vitest';
import { Direction, ReasonCode, verifyIntent, type TradeIntent, type ArbiterPolicy } from '../src/arbiter/index.js';
import type { Address, Hex } from 'viem';

const DEFAULT_POLICY: ArbiterPolicy = {
  allowedChainIds: [196],
  maxSizeUsd: 5_000_000n * 10n ** 18n,
  maxSlippageBps: 2000,
};

const NOW = 1_750_000_000n; // arbitrary reference timestamp

function makeIntent(overrides: Partial<TradeIntent> = {}): TradeIntent {
  return {
    debateHash: '0x' + 'aa'.repeat(32) as Hex,
    trader: '0x09a81ff70ddbc5e8b88f168b3eef01384b6cdcea' as Address,
    symbol: 'BTC',
    direction: Direction.Long,
    sizeUsd: 1000n * 10n ** 18n,
    entryRef: 50000n * 10n ** 8n,
    slippageMaxBps: 50,
    treasury: '0x09a81ff70ddbc5e8b88f168b3eef01384b6cdcea' as Address,
    nonce: 1n,
    expiresAt: NOW + 3600n,
    ...overrides,
  };
}

describe('verifyIntent', () => {
  it('approves a well-formed intent', async () => {
    const r = await verifyIntent(makeIntent(), DEFAULT_POLICY, {
      chainId: 196,
      signer: '0x' + '1'.repeat(40) as Address,
      now: NOW,
    });
    expect(r.approved).toBe(true);
    expect(r.reasonCode).toBe(ReasonCode.OK);
  });

  it('rejects wrong chain', async () => {
    const r = await verifyIntent(makeIntent(), DEFAULT_POLICY, {
      chainId: 1,
      signer: '0x' + '1'.repeat(40) as Address,
      now: NOW,
    });
    expect(r.approved).toBe(false);
    expect(r.reasonCode).toBe(ReasonCode.BadChain);
  });

  it('rejects size = 0', async () => {
    const r = await verifyIntent(makeIntent({ sizeUsd: 0n }), DEFAULT_POLICY, {
      chainId: 196,
      signer: '0x' + '1'.repeat(40) as Address,
      now: NOW,
    });
    expect(r.approved).toBe(false);
    expect(r.reasonCode).toBe(ReasonCode.BadSize);
  });

  it('rejects slippage above ceiling', async () => {
    const r = await verifyIntent(makeIntent({ slippageMaxBps: 2001 }), DEFAULT_POLICY, {
      chainId: 196,
      signer: '0x' + '1'.repeat(40) as Address,
      now: NOW,
    });
    expect(r.approved).toBe(false);
    expect(r.reasonCode).toBe(ReasonCode.BadSlippage);
  });

  it('rejects null treasury', async () => {
    const r = await verifyIntent(
      makeIntent({ treasury: '0x0000000000000000000000000000000000000000' as Address }),
      DEFAULT_POLICY,
      { chainId: 196, signer: '0x' + '1'.repeat(40) as Address, now: NOW }
    );
    expect(r.approved).toBe(false);
    expect(r.reasonCode).toBe(ReasonCode.BadTreasury);
  });

  it('rejects expired intent', async () => {
    const r = await verifyIntent(makeIntent({ expiresAt: NOW - 1n }), DEFAULT_POLICY, {
      chainId: 196,
      signer: '0x' + '1'.repeat(40) as Address,
      now: NOW,
    });
    expect(r.approved).toBe(false);
    expect(r.reasonCode).toBe(ReasonCode.Expired);
  });

  it('rejects nonce reuse', async () => {
    const policy: ArbiterPolicy = {
      ...DEFAULT_POLICY,
      isNonceUsed: async () => true,
    };
    const r = await verifyIntent(makeIntent(), policy, {
      chainId: 196,
      signer: '0x' + '1'.repeat(40) as Address,
      now: NOW,
    });
    expect(r.approved).toBe(false);
    expect(r.reasonCode).toBe(ReasonCode.NonceUsed);
  });
});
