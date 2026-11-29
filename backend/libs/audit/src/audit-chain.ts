/**
 * @file    audit-chain.ts
 * @module  AuditModule
 *
 * @description
 * Audit chain. In plain words: the hash that links each audit row to the row before it in the same company chain, so a changed, removed or reordered row is found. The hash is SHA-256 over a fixed text of the row and the hash before it.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-006
 * @subtask        ST-SEC01-006-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { createHash } from 'node:crypto';

/** The hash before the first row of a chain. */
export const GENESIS_HASH = '0'.repeat(64);

/** The fields of a row that the hash covers. */
export interface ChainFields {
  chain: string;
  actor: string;
  companyCode?: string | null;
  kind: string;
  entity?: string | null;
  entityKey?: string | null;
  reason?: string | null;
  permissionKey?: string | null;
  code?: string | null;
  createdAt: Date;
  before?: unknown;
  after?: unknown;
}

/** JSON with the keys in order and no spaces: the same text in every language and every run. */
export function canonicalJson(value: unknown): string {
  if (value === undefined || value === null) return 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (typeof value === 'object' && !(value instanceof Date)) {
    return `{${Object.keys(value as object).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`).join(',')}}`;
  }
  return JSON.stringify(value instanceof Date ? value.toISOString() : value);
}

/**
 * AuditChain.
 *
 * In plain words: the hash link of the audit chain
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-006
 *   ac:        AC-SEC-PLT-34, AC-SEC-PLT-36
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
export class AuditChain {
  /**
   * canonical.
   *
   * In plain words: the text that is hashed: the hash before, then the fields in a fixed order, separated by the unit separator character.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-006
   * @subtask   ST-SEC01-006-BE-02
   * @ac        AC-SEC-PLT-34
   * @status    built
   *
   * @param prevHash The hash of the row before
   * @param f The fields of the row
   * @returns The text
   */
  static canonical(prevHash: string, f: ChainFields): string {
    return [prevHash, f.chain, f.actor, f.companyCode ?? '', f.kind, f.entity ?? '', f.entityKey ?? '', f.reason ?? '', f.permissionKey ?? '', f.code ?? '', f.createdAt.toISOString(), canonicalJson(f.before), canonicalJson(f.after)].join('\u001f');
  }

  /**
   * hash.
   *
   * In plain words: SHA-256 of the canonical text, in hexadecimal.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-006
   * @subtask   ST-SEC01-006-BE-02
   * @ac        AC-SEC-PLT-34
   * @status    built
   *
   * @param prevHash The hash of the row before
   * @param f The fields of the row
   * @returns 64 hexadecimal characters
   */
  static hash(prevHash: string, f: ChainFields): string {
    return createHash('sha256').update(AuditChain.canonical(prevHash, f)).digest('hex');
  }
}
