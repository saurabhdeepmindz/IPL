/**
 * @file    masking.helper.ts
 * @module  CommonModule
 *
 * @description
 * Masking helper. In plain words: replaces the value of every sensitive field (password, token, secret, one-time password, hash) with a fixed mask, and shows an employee code or an e-mail address only in part, in logs and in answers. It never changes the original. (Placed in libs/common, a lower layer than the audit library that uses it.)
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-006
 * @subtask        ST-SEC01-006-BE-04
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

/** The mask that replaces a secret. */
export const MASK = '[removed]';

const SENSITIVE_KEYS = /^(password|passwordhash|newpassword|temporarypassword|token|accesstoken|refreshtoken|otp|onetimepassword|secret|clientsecret|authorization|cookie|hash|tokenhash)$/i;

/**
 * MaskingHelper.
 *
 * In plain words: masks sensitive fields and partly hides codes and e-mail addresses
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-006
 *   ac:        AC-SEC-PLT-10, AC-SEC-PLT-37
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
export class MaskingHelper {
  /**
   * mask.
   *
   * In plain words: walks a value and gives back a copy in which every field with a sensitive name holds the mask; arrays and nested objects are walked, dates are kept.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-006
   * @subtask   ST-SEC01-006-BE-04
   * @ac        AC-SEC-PLT-10
   * @status    built
   *
   * @param value Any JSON-like value
   * @returns A copy with the sensitive fields masked
   */
  static mask(value: unknown): unknown {
    if (Array.isArray(value)) return value.map((v) => MaskingHelper.mask(v));
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, SENSITIVE_KEYS.test(k) ? MASK : MaskingHelper.mask(v)]));
    }
    return value;
  }

  /**
   * maskCode.
   *
   * In plain words: shows only the first two characters of an employee code: 10002 becomes 10***.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-006
   * @subtask   ST-SEC01-006-BE-04
   * @ac        AC-SEC-PLT-37
   * @status    built
   *
   * @param code The employee code
   * @returns The partly hidden code
   */
  static maskCode(code: string): string {
    return code.length <= 2 ? '***' : `${code.slice(0, 2)}${'*'.repeat(Math.min(code.length - 2, 3))}`;
  }

  /**
   * maskEmail.
   *
   * In plain words: shows the first character of the name and the domain: a.kumar@ipl.example becomes a***@ipl.example.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-006
   * @subtask   ST-SEC01-006-BE-04
   * @ac        AC-SEC-PLT-37
   * @status    built
   *
   * @param email The e-mail address
   * @returns The partly hidden address
   */
  static maskEmail(email: string): string {
    const at = email.indexOf('@');
    return at < 1 ? '***' : `${email[0]}***${email.slice(at)}`;
  }
}
