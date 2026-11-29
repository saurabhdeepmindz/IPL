/**
 * @file    global-exception.filter.security.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the error body (AC-SEC-PLT-23, decision L-04). In plain words: an error that is not an application error shows only the standard text of its status in production and never carries details; an application error keeps its own code, message, fields and details.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-007
 * @subtask        ST-SEC01-007-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { BadRequestException, HttpException } from '@nestjs/common';
import { AppException } from '../errors/app.exception';
import { GlobalExceptionFilter } from './global-exception.filter';

function run(exception: unknown, appEnv: string) {
  let out: { status: number; body: { error: Record<string, unknown> } } = { status: 0, body: { error: {} } };
  const res = { status: (s: number) => ({ json: (b: never) => (out = { status: s, body: b }) }) };
  new GlobalExceptionFilter({ get: () => appEnv } as never).catch(exception, { switchToHttp: () => ({ getResponse: () => res }) } as never);
  return out;
}

describe('The error body reveals no internals (US-SEC01-007)', () => {
  /** @tc TC-SEC01-007-J04 @story US-SEC01-007 @ac AC-SEC-PLT-23 @subtask ST-SEC01-007-BE-03 In plain words: a framework error in production shows only the standard text of its status and no details. */
  it('TC-SEC01-007-J04 a framework error in production shows the standard text and no details', () => {
    const e = new BadRequestException({ message: 'Unexpected token } in JSON at position 17', details: { path: 'C:/secret/app.ts' } });
    const prod = run(e, 'prod');
    expect(prod.status).toBe(400);
    expect(prod.body.error).toMatchObject({ code: 'BAD_REQUEST', message: 'The request could not be understood.' });
    expect(prod.body.error.details).toBeUndefined();
    expect(JSON.stringify(prod.body)).not.toContain('secret');
  });

  /** @tc TC-SEC01-007-J05 @story US-SEC01-007 @ac AC-SEC-PLT-23 @subtask ST-SEC01-007-BE-03 In plain words: outside production the message stays (it helps the developer); an application error keeps its own code, message, fields and details everywhere. */
  it('TC-SEC01-007-J05 development keeps the message; an application error keeps everything everywhere', () => {
    expect(run(new HttpException('Thing', 418), 'dev').body.error.message).toBe('Thing');
    for (const env of ['dev', 'prod']) {
      const app = run(new AppException(409, 'DUPLICATE_X', 'Already there', [{ field: 'x', message: 'dup' }], { reference: 'R-1' }), env);
      expect(app.body.error).toMatchObject({ code: 'DUPLICATE_X', message: 'Already there', fields: [{ field: 'x', message: 'dup' }], details: { reference: 'R-1' } });
    }
  });
});
