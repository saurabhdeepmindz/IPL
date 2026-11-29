/**
 * @file    audit-chain.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the audit chain and its verifier (AC-SEC-PLT-34, 36). In plain words: the hash is the same every time for the same row, depends on the row before, and the verifier finds a changed row, a removed row and a changed order.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-006
 * @subtask        ST-SEC01-006-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { AuditChain, ChainFields, GENESIS_HASH, canonicalJson } from './audit-chain';
import { AuditChainVerifier, ChainedRow } from './services/audit-chain.verifier';

const fields = (n: number, over: Partial<ChainFields> = {}): ChainFields => ({ chain: 'IPL', actor: '10001', companyCode: 'IPL', kind: 'CHANGE', entity: 'User', entityKey: `k${n}`, reason: `r${n}`, createdAt: new Date(Date.UTC(2026, 10, 30, 10, 0, n)), before: { b: n }, after: { a: n, z: [1, 2] }, ...over });
function chainOf(count: number): ChainedRow[] {
  const rows: ChainedRow[] = [];
  let prev = GENESIS_HASH;
  for (let i = 1; i <= count; i += 1) {
    const f = fields(i);
    const entryHash = AuditChain.hash(prev, f);
    rows.push({ ...f, seq: i, prevHash: prev, entryHash });
    prev = entryHash;
  }
  return rows;
}

describe('The audit chain links every row to the one before (US-SEC01-006)', () => {
  /** @tc TC-SEC01-006-J03 @story US-SEC01-006 @ac AC-SEC-PLT-34 @subtask ST-SEC01-006-BE-02 In plain words: the same row and the same previous hash always give the same 64-character hash; the key order of the data does not matter. */
  it('TC-SEC01-006-J03 the hash is stable, 64 characters, and independent of key order', () => {
    const a = AuditChain.hash(GENESIS_HASH, fields(1));
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(AuditChain.hash(GENESIS_HASH, fields(1))).toBe(a);
    expect(AuditChain.hash(GENESIS_HASH, fields(1, { after: { z: [1, 2], a: 1 } }))).toBe(a);
    expect(AuditChain.hash('f'.repeat(64), fields(1))).not.toBe(a);
    expect(canonicalJson({ b: 1, a: { d: null, c: 'x' } })).toBe('{"a":{"c":"x","d":null},"b":1}');
  });

  /** @tc TC-SEC01-006-J04 @story US-SEC01-006 @ac AC-SEC-PLT-34 @subtask ST-SEC01-006-BE-03 In plain words: an untouched chain is ok. */
  it('TC-SEC01-006-J04 an untouched chain verifies', () => {
    expect(AuditChainVerifier.verify(chainOf(5))).toEqual({ ok: true, count: 5 });
  });

  /** @tc TC-SEC01-006-J05 @story US-SEC01-006 @ac AC-SEC-PLT-34 @subtask ST-SEC01-006-BE-03 In plain words: a changed row, a removed row and a changed order are each found, with the number of the first broken row. */
  it('TC-SEC01-006-J05 a changed row, a removed row and a changed order are found', () => {
    const changed = chainOf(5);
    changed[2] = { ...changed[2], reason: 'edited later' };
    expect(AuditChainVerifier.verify(changed)).toEqual({ ok: false, seq: 3, reason: 'changed' });
    const removed = chainOf(5).filter((r) => r.seq !== 3);
    expect(AuditChainVerifier.verify(removed)).toEqual({ ok: false, seq: 4, reason: 'removed-or-reordered' });
    const [a, b, c, d, e] = chainOf(5);
    expect(AuditChainVerifier.verify([a, c, b, d, e])).toMatchObject({ ok: false, reason: 'removed-or-reordered' });
  });
});
