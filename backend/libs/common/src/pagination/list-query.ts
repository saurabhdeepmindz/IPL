/**
 * @file    list-query.ts
 * @module  CommonModule
 *
 * @description
 * List query whitelist. In plain words: a sort or filter name asked by a caller must be on the list of the contract; anything else is refused with a validation failure naming the field, so a caller never chooses a column or writes SQL.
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

import { ValidationFailedException } from '../errors/validation-failed.exception';

/**
 * ListQuery.
 *
 * In plain words: the whitelist of sort and filter names
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-002
 *   ac:        AC-SEC-PLT-15
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
export class ListQuery {
  /**
   * pick.
   *
   * In plain words: returns the value when it is on the list, otherwise refuses with a validation failure naming the field.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-002
   * @subtask   ST-SEC01-002-BE-03
   * @ac        AC-SEC-PLT-15
   * @status    built
   *
   * @param value The asked value
   * @param allowed The names the contract allows
   * @param field The name of the field, for the message
   * @returns The value
   * @throws ValidationFailedException The value is not on the list
   */
  static pick<T extends string>(value: string, allowed: readonly T[], field: string): T {
    if (!(allowed as readonly string[]).includes(value)) throw new ValidationFailedException([{ field, message: `Must be one of: ${allowed.join(', ')}` }]);
    return value as T;
  }

  /**
   * sort.
   *
   * In plain words: checks a sort such as `name:desc`: the name must be on the list and the direction asc or desc; nothing asked gives nothing.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-002
   * @subtask   ST-SEC01-002-BE-03
   * @ac        AC-SEC-PLT-15
   * @status    built
   *
   * @param value The asked sort, or nothing
   * @param allowed The sort names the contract allows
   * @param field The name of the field, for the message (default sort)
   * @returns The sort as asked, or undefined
   * @throws ValidationFailedException The name or the direction is not allowed
   */
  static sort(value: string | undefined, allowed: readonly string[], field = 'sort'): string | undefined {
    if (value === undefined || value === '') return undefined;
    const parts = value.split(':');
    if (parts.length > 2) throw new ValidationFailedException([{ field, message: 'Use name or name:asc or name:desc' }]);
    ListQuery.pick(parts[0], allowed, field);
    if (parts[1] !== undefined) ListQuery.pick(parts[1], ['asc', 'desc'], field);
    return value;
  }
}
