/**
 * @file    deny-by-default.guard.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the deny-by-default guard of the Auth API (AC-SEC-PLT-01, decision L-01). In plain words: a route must be marked public or carry a guard of its own; a route with neither is refused with 401, so a new route can never be open by accident.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-001
 * @subtask        ST-SEC01-001-BE-06
 * @lld            LLD-EPIC-SEC-01 v0.4 §6.1
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.4.md
 * @status         built
 */

import { UnauthenticatedAppException } from '@libs/common';
import { DenyByDefaultGuard } from './deny-by-default.guard';

class Own {}
function handlerWith(guards: unknown[] | undefined): () => void {
  const fn = () => undefined;
  if (guards) Reflect.defineMetadata('__guards__', guards, fn);
  return fn;
}
function run(opts: { isPublic?: boolean; handlerGuards?: unknown[]; classGuards?: unknown[] }) {
  const klass = class {};
  if (opts.classGuards) Reflect.defineMetadata('__guards__', opts.classGuards, klass);
  const reflector = { getAllAndOverride: jest.fn(() => opts.isPublic === true) };
  const guard = new DenyByDefaultGuard(reflector as never);
  return () => guard.canActivate({ getHandler: () => handlerWith(opts.handlerGuards), getClass: () => klass } as never);
}

describe('The Auth API denies a route by default (US-SEC01-001)', () => {
  /** @tc TC-SEC01-001-J03 @story US-SEC01-001 @ac AC-SEC-PLT-01 @subtask ST-SEC01-001-BE-06 In plain words: a route with no mark and no guard of its own is refused with 401. */
  it('TC-SEC01-001-J03 an unmarked, unguarded route is refused', () => {
    expect(run({})).toThrow(UnauthenticatedAppException);
  });

  /** @tc TC-SEC01-001-J04 @story US-SEC01-001 @ac AC-SEC-PLT-01 @subtask ST-SEC01-001-BE-06 In plain words: a route marked public passes. */
  it('TC-SEC01-001-J04 a route marked public passes', () => {
    expect(run({ isPublic: true })()).toBe(true);
  });

  /** @tc TC-SEC01-001-J05 @story US-SEC01-001 @ac AC-SEC-PLT-01 @subtask ST-SEC01-001-BE-06 In plain words: a route with a guard of its own, on the method or on the class, passes this guard and is left to its own. */
  it('TC-SEC01-001-J05 a route with its own guard passes to it', () => {
    expect(run({ handlerGuards: [Own] })()).toBe(true);
    expect(run({ classGuards: [Own] })()).toBe(true);
  });
});
