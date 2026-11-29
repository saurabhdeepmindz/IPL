/**
 * @file           log-value.encoder.spec.ts
 * @module         CommonModule
 *
 * @description
 * Unit tests of the log value encoder (Jest). Written before the code. In plain words: line breaks in a value cannot start a second log line.
 *
 * @author         Deepmindz AMS team
 * @version        0.1.0
 * @since          2026-11-29
 *
 * @story          US-SEC01-015
 * @subtask        ST-SEC01-015-BE-01
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.18
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/common/src/logging/log-value.encoder.spec.ts
 * @lld-synced     v0.10
 * @status         built
 */

import { LogValueEncoder } from './log-value.encoder';

/**
 * @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
 * Supporting unit tests of TC-SEC01-015-S01.
 */
describe('LogValueEncoder', () => {
  const lf = String.fromCharCode(10);
  const cr = String.fromCharCode(13);

  it('encodes carriage return, line feed and the Unicode line separators in a string', () => {
    const text = `a${cr}${lf}b${String.fromCharCode(0x2028)}c${String.fromCharCode(0x2029)}d${String.fromCharCode(0x85)}e`;
    const encoded = LogValueEncoder.encode(text) as string;
    expect(encoded).toBe('a\\r\\nb\\u2028c\\u2029d\\u0085e');
    expect(/[\r\n\u2028\u2029\u0085]/.test(encoded)).toBe(false);
  });

  it('walks arrays and objects, keys included, and returns a copy', () => {
    const input = { [`k${lf}ey`]: [`x${lf}y`, 3], nested: { v: `p${cr}q` } };
    const out = LogValueEncoder.encode(input) as Record<string, unknown>;
    expect(JSON.stringify(out)).not.toMatch(/[\r\n]/);
    expect(out['k\\ney']).toEqual(['x\\ny', 3]);
    expect(input.nested.v).toBe(`p${cr}q`);
  });

  it('leaves numbers, booleans, null and undefined as they are', () => {
    expect(LogValueEncoder.encode(5)).toBe(5);
    expect(LogValueEncoder.encode(true)).toBe(true);
    expect(LogValueEncoder.encode(null)).toBeNull();
    expect(LogValueEncoder.encode(undefined)).toBeUndefined();
  });
});
