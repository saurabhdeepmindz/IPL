/**
 * @file          log-value.encoder.ts
 * @module        CommonModule
 *
 * @description
 * Log value encoder. In plain words: removes line breaks from any value before it is written to a log line.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-015
 * @subtask       ST-SEC01-015-BE-01
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.18
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/common/src/logging/log-value.encoder.ts
 * @lld-synced    v0.10
 * @status        built
 */

/** The characters that end a line, and how each is written instead. */
const BREAKS = /[\r\n\u2028\u2029\u0085]/g;
const WRITTEN: Record<string, string> = { '\r': '\\r', '\n': '\\n', '\u2028': '\\u2028', '\u2029': '\\u2029', '\u0085': '\\u0085' };

/**
 * LogValueEncoder.
 *
 * In plain words: turns carriage return, line feed and the Unicode line separators into visible escapes, so that one value cannot start a second log line.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-015
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.18
 * @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
 */
export class LogValueEncoder {
  /**
   * encode.
   *
   * In plain words: returns a copy of the value in which every string (and every object key) has its line breaks written as escapes; other types are left as they are.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-015
   * @subtask   ST-SEC01-015-BE-01
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.18
   * @ac        AC-US-SEC01-015-01
   * @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
   * @status    built
   *
   * @param value Any JSON-like value
   * @returns A copy that cannot break a log line
   */
  static encode(value: unknown): unknown {
    if (typeof value === 'string') return value.replace(BREAKS, (c) => WRITTEN[c]);
    if (Array.isArray(value)) return value.map((v) => LogValueEncoder.encode(v));
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [LogValueEncoder.encode(k) as string, LogValueEncoder.encode(v)]));
    }
    return value;
  }
}
