/**
 * @file    employee-code.pipe.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of DEF-SEC-005 (a control character in a path identifier made four routes answer 500). In plain words: the employee code in the path must be one to five letters or digits; anything else is "no such user" (404), the same rule as the role identifier, and nothing reaches the database.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-002
 * @subtask        ST-SEC01-002-BE-03
 * @defect         DEF-SEC-005
 * @owasp          A03 AC-SEC-PLT-11  (SC-A03-01)
 * @lld            LLD-EPIC-SEC-01 v0.10 §6
 * @status         built
 */

import { NotFoundAppException } from '../errors/not-found.exception';
import { EmployeeCodePipe } from './employee-code.pipe';

describe('EmployeeCodePipe (DEF-SEC-005)', () => {
  const pipe = new EmployeeCodePipe();

  /** @tc TC-SEC01-002-S09 @story US-SEC01-002 @ac AC-SEC-PLT-11 @defect DEF-SEC-005 @owasp A03 AC-SEC-PLT-11 (SC-A03-01) */
  it('S09 a code of one to five letters or digits passes unchanged', () => {
    expect(pipe.transform('10001')).toBe('10001');
    expect(pipe.transform('90000')).toBe('90000');
    expect(pipe.transform('ZZ999')).toBe('ZZ999');
    expect(pipe.transform('A1')).toBe('A1');
  });

  /** @tc TC-SEC01-002-S10 @story US-SEC01-002 @ac AC-SEC-PLT-11 @defect DEF-SEC-005 @owasp A03 AC-SEC-PLT-11 (SC-A03-01) */
  it.each([
    ['empty', ''],
    ['six characters', '100012'],
    ['NUL character', 'a\u0000b'],
    ['control characters', '‮\u0000\u001f'],
    ['markup', '<script>'],
    ['very long', 'A'.repeat(5000)],
    ['spaces', ' 10001 '],
  ])('S10 %s is refused as no such user', (_name, value) => {
    expect(() => pipe.transform(value as string)).toThrow(NotFoundAppException);
  });
});
