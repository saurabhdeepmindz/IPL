/**
 * @file    userFormSchema.test.ts
 * @module  Tests
 *
 * @description
 * Vitest cases of the messages of the user form (gaps of the first test-case review, 30 Nov 2026). In plain words: the employee code must be five digits, a user needs one company with one role, and a valid-to date cannot be before the valid-from date, each with its message; the search box takes at most 100 characters.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-ADM-01
 * @story          US-ADM01-004
 * @subtask        ST-ADM01-004-FE-03
 * @lld            LLD-EPIC-ADM-01 v0.32 §6.3
 * @lld-file       docs/modules/ADM-A1/lld/EPIC-ADM-01/LLD-EPIC-ADM-01-Users-Roles-and-Permissions-v0.32.md
 * @status         built
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { userFormSchema } from '@/features/users/schemas/userFormSchema';

const base = { employeeCode: '20001', fullName: 'New Person', email: 'new.person@example.invalid', departmentId: 'd1', designationId: 'g1', signIn: 'LOCAL' as const, companies: [{ companyCode: 'IPL', roleIds: ['r1'], validFrom: '2026-12-01', validTo: '' }] };
const messages = (over: object): string[] => {
  const r = userFormSchema.safeParse({ ...base, ...over });
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('user form messages', () => {
  /** @tc TC-ADM01-004-V01 @story US-ADM01-004 @ac AC-US004-01 */
  it('V01 an employee code that is not five digits says Enter 5 digits', () => {
    for (const code of ['', '1234', '123456', 'abcde', '12 45']) expect(messages({ employeeCode: code })).toContain('Enter 5 digits');
    expect(messages({ employeeCode: '20001' })).toEqual([]);
  });

  /** @tc TC-ADM01-004-V03 @story US-ADM01-004 @ac AC-US004-01 */
  it('V03 a user needs one company with one role', () => {
    expect(messages({ companies: [] })).toContain('Give the user at least one company with one role');
    expect(messages({ companies: [{ companyCode: 'IPL', roleIds: [], validFrom: '2026-12-01', validTo: '' }] })).toContain('Give the user at least one company with one role');
  });

  /** @tc TC-ADM01-004-V04 @story US-ADM01-004 @ac AC-US004-01 */
  it('V04 valid-to before valid-from says Valid-to must not be before valid-from; the same day is fine', () => {
    expect(messages({ companies: [{ companyCode: 'IPL', roleIds: ['r1'], validFrom: '2026-12-10', validTo: '2026-12-01' }] })).toContain('Valid-to must not be before valid-from');
    expect(messages({ companies: [{ companyCode: 'IPL', roleIds: ['r1'], validFrom: '2026-12-10', validTo: '2026-12-10' }] })).toEqual([]);
  });

  /**
   * @tc TC-ADM01-002-V01
   * @story US-ADM01-002
   * @ac AC-US002-02
   * @defect DEF-ADM-002
   * Expected failure until DEF-ADM-002 is fixed: the search box of the user list has no 100-character limit (found by this review).
   */
  it.fails('V01 the search box stops accepting more than 100 characters', () => {
    const source = readFileSync(join(process.cwd(), 'src/features/users/components/UserFilters/UserFilters.tsx'), 'utf8');
    const input = source.split('\n').find((l) => l.includes('aria-label="Search users"')) ?? '';
    expect(input).toMatch(/maxLength=\{?"?100/);
  });
});
