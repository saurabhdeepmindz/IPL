/**
 * @file    masking.helper.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the masking helper (AC-SEC-PLT-10, 37). In plain words: sensitive fields are masked wherever they sit, the original is never changed, and codes and e-mail addresses are shown only in part.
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

import { MASK, MaskingHelper } from './masking.helper';

describe('MaskingHelper hides secrets and personal data (US-SEC01-006)', () => {
  /** @tc TC-SEC01-006-J01 @story US-SEC01-006 @ac AC-SEC-PLT-10 @subtask ST-SEC01-006-BE-04 In plain words: sensitive names are masked at any depth, in arrays too; the original stays as it was; dates and other values are kept. */
  it('TC-SEC01-006-J01 masks sensitive fields at any depth and leaves the original alone', () => {
    const original = { user: 'a', Password: 'x', nested: { refreshToken: 'r', list: [{ otp: '1' }, { ok: 2 }] }, at: new Date('2026-11-30T00:00:00Z') };
    const out = MaskingHelper.mask(original) as typeof original;
    expect(out.Password).toBe(MASK);
    expect(out.nested.refreshToken).toBe(MASK);
    expect(out.nested.list).toEqual([{ otp: MASK }, { ok: 2 }]);
    expect(out.user).toBe('a');
    expect(out.at).toEqual(original.at);
    expect(original.Password).toBe('x');
  });

  /** @tc TC-SEC01-006-J02 @story US-SEC01-006 @ac AC-SEC-PLT-37 @subtask ST-SEC01-006-BE-04 In plain words: an employee code and an e-mail address are shown in part. */
  it('TC-SEC01-006-J02 shows an employee code and an e-mail address only in part', () => {
    expect(MaskingHelper.maskCode('10002')).toBe('10***');
    expect(MaskingHelper.maskCode('1')).toBe('***');
    expect(MaskingHelper.maskEmail('a.kumar@ipl.example')).toBe('a***@ipl.example');
    expect(MaskingHelper.maskEmail('nonsense')).toBe('***');
  });
});
