/**
 * @file          mail-header.cleaner.ts
 * @module        MailmanModule
 *
 * @description
 * Mail header cleaner. In plain words: removes line breaks from every value that goes into an e-mail header.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-015
 * @subtask       ST-SEC01-015-BE-02
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.18
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/mailman/src/mail-header.cleaner.ts
 * @lld-synced    v0.10
 * @status        built
 */

/** Carriage return, line feed and the Unicode line separators. */
const BREAKS = /[\r\n\u2028\u2029\u0085]/g;

/**
 * MailHeaderCleaner.
 *
 * In plain words: removes line breaks from every value that goes into an e-mail header, so that a crafted value cannot add a header or a recipient.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-015
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.18
 * @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
 */
export class MailHeaderCleaner {
  /**
   * clean.
   *
   * In plain words: returns the value without line breaks, trimmed.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-015
   * @subtask   ST-SEC01-015-BE-02
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.18
   * @ac        AC-US-SEC01-015-01
   * @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
   * @status    built
   *
   * @returns string
   */
  static clean(value: string): string {
    return value.replace(BREAKS, '').trim();
  }

  /**
   * recipient.
   *
   * In plain words: cleans a recipient address and refuses one that is empty after cleaning.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-015
   * @subtask   ST-SEC01-015-BE-02
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.18
   * @ac        AC-US-SEC01-015-01
   * @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
   * @status    built
   *
   * @throws Error 'The recipient address is not valid'
   */
  static recipient(value: string): string {
    const cleaned = MailHeaderCleaner.clean(value);
    if (!cleaned) throw new Error('The recipient address is not valid');
    return cleaned;
  }
}
