/**
 * @file    list-query.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the sort and filter whitelist (AC-SEC-PLT-15). In plain words: a sort or filter name that is not on the list of the contract is refused with a validation failure naming the field; a name on the list passes; nothing asked passes as nothing.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-002
 * @subtask        ST-SEC01-002-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { ListQuery } from './list-query';
import { ValidationFailedException } from '../errors/validation-failed.exception';

const ALLOWED = ['name', 'employeeCode', 'status'] as const;

describe('ListQuery whitelists sort and filter names (US-SEC01-002)', () => {
  /** @tc TC-SEC01-002-J05 @story US-SEC01-002 @ac AC-SEC-PLT-15 @subtask ST-SEC01-002-BE-03 In plain words: a sort on the list passes with its direction; nothing asked gives nothing. */
  it('TC-SEC01-002-J05 a sort on the list passes, an empty one passes as nothing', () => {
    expect(ListQuery.sort('name:desc', ALLOWED)).toBe('name:desc');
    expect(ListQuery.sort('status', ALLOWED)).toBe('status');
    expect(ListQuery.sort(undefined, ALLOWED)).toBeUndefined();
  });

  /** @tc TC-SEC01-002-J06 @story US-SEC01-002 @ac AC-SEC-PLT-15 @subtask ST-SEC01-002-BE-03 In plain words: a name that is not on the list, a wrong direction and text that looks like SQL are refused and the field is named. */
  it('TC-SEC01-002-J06 a name off the list, a wrong direction and SQL-looking text are refused naming the field', () => {
    for (const bad of ['password_hash:asc', 'name:sideways', 'name; DROP TABLE users', "name' OR '1'='1", 'name:asc:extra']) {
      try {
        ListQuery.sort(bad, ALLOWED);
        throw new Error(`not refused: ${bad}`);
      } catch (e) {
        expect(e).toBeInstanceOf(ValidationFailedException);
        expect((e as ValidationFailedException).getResponse()).toMatchObject({ fields: [{ field: 'sort' }] });
      }
    }
  });

  /** @tc TC-SEC01-002-J07 @story US-SEC01-002 @ac AC-SEC-PLT-15 @subtask ST-SEC01-002-BE-03 In plain words: pick works for any named value (a filter), with the field name the caller gives. */
  it('TC-SEC01-002-J07 pick refuses a filter value off the list and names the field', () => {
    expect(ListQuery.pick('active', ['all', 'active'], 'status')).toBe('active');
    expect(() => ListQuery.pick('deleted', ['all', 'active'], 'status')).toThrow(ValidationFailedException);
  });
});
