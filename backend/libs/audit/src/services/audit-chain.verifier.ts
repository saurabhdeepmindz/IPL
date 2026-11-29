/**
 * @file    audit-chain.verifier.ts
 * @module  AuditModule
 *
 * @description
 * Audit chain verifier. In plain words: recomputes the hash of every row of a chain in the order they were written and reports the first row that was changed, or the first place where a row was removed or the order was changed.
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

import { AuditChain, ChainFields, GENESIS_HASH } from '../audit-chain';

/** A chained row as read back from the database. */
export interface ChainedRow extends ChainFields {
  seq: bigint | number;
  prevHash: string;
  entryHash: string;
}

/** The result of a check. */
export type ChainCheck = { ok: true; count: number } | { ok: false; seq: bigint | number; reason: 'changed' | 'removed-or-reordered' };

/**
 * AuditChainVerifier.
 *
 * In plain words: the check of an audit chain
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-006
 *   ac:        AC-SEC-PLT-34
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
export class AuditChainVerifier {
  /**
   * verify.
   *
   * In plain words: walks the rows in the order of writing; each row must name the hash of the row before it, and its own hash must be the hash of its fields.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-006
   * @subtask   ST-SEC01-006-BE-03
   * @ac        AC-SEC-PLT-34
   * @status    built
   *
   * @param rows The rows of one chain, in the order of writing
   * @param startHash The hash before the first row (the start of the chain unless a block is checked from a saved point)
   * @returns Ok with the count, or the first broken row and why
   */
  static verify(rows: ChainedRow[], startHash: string = GENESIS_HASH): ChainCheck {
    let previous = startHash;
    for (const row of rows) {
      if (row.prevHash !== previous) return { ok: false, seq: row.seq, reason: 'removed-or-reordered' };
      if (AuditChain.hash(row.prevHash, row) !== row.entryHash) return { ok: false, seq: row.seq, reason: 'changed' };
      previous = row.entryHash;
    }
    return { ok: true, count: rows.length };
  }
}
