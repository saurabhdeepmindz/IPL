/**
 * @file    employee-code.pipe.ts
 * @module  Common
 *
 * @description
 * Pipe for the employee code in the path. In plain words: the code must be one to five letters or digits (the column holds five characters; users made through the API have five digits); anything else is "no such user" (404) and nothing reaches the database.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-002
 * @subtask        ST-SEC01-002-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.11 §6i
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.11.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/common/src/pipes/employee-code.pipe.ts
 * @lld-synced     v0.11
 * @owasp A03 AC-SEC-PLT-11  (SC-A03-01)
 * @status         built
 */
import { Injectable, PipeTransform } from '@nestjs/common';
import { NotFoundAppException } from '../errors/not-found.exception';

@Injectable()
export class EmployeeCodePipe implements PipeTransform<string, string> {
  /**
   * transform.
   *
   * In plain words: lets a code of one to five letters or digits through and refuses everything else as "no such user".
   *
   * @param value The employee code as it stands in the path
   * @returns The same code
   * @throws NotFoundAppException - USER_NOT_FOUND (404) for any other value
   */
  transform(value: string): string {
    if (typeof value === 'string' && /^[A-Za-z0-9]{1,5}$/.test(value)) return value;
    throw new NotFoundAppException('USER_NOT_FOUND', 'No such user');
  }
}
