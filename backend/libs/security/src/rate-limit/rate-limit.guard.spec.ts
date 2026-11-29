/**
 * @file    rate-limit.guard.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the rate-limit guard (AC-SEC-PLT-18, B-08). In plain words: the guard counts the calls of a signed-in user (or of an address when nobody is signed in) in a window whose size and limit are settings; the call over the limit is refused with 429 RATE_LIMITED and the seconds to wait; routes without the mark are not counted.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-002
 * @subtask        ST-SEC01-002-BE-04
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { RateLimitGuard } from './rate-limit.guard';

const ctx = (user: unknown, ip = '10.0.0.1') => ({ switchToHttp: () => ({ getRequest: () => ({ user, ip }) }), getHandler: () => 'h', getClass: () => 'c' }) as never;
const settings = (values: Record<string, number>) => ({ getNumber: (k: string) => values[k] ?? 0 }) as never;
const SETTINGS = { 'limit.search.perUser': 3, 'limit.search.windowSeconds': 60 };

function make(kind: string | undefined, hits: { allowed: boolean; retryAfterSeconds: number }[]) {
  const limiter = { hit: jest.fn(async () => hits.shift() ?? { allowed: true, retryAfterSeconds: 0 }) };
  const reflector = { getAllAndOverride: jest.fn(() => kind) };
  return { guard: new RateLimitGuard(reflector as never, limiter as never, settings(SETTINGS)), limiter };
}

describe('RateLimitGuard counts the calls of a user (US-SEC01-002)', () => {
  /** @tc TC-SEC01-002-J08 @story US-SEC01-002 @ac AC-SEC-PLT-18 @subtask ST-SEC01-002-BE-04 In plain words: the key is the user, the limit and the window come from the settings of the kind. */
  it('TC-SEC01-002-J08 counts by user with the limit and window of the settings', async () => {
    const { guard, limiter } = make('search', []);
    expect(await guard.canActivate(ctx({ userId: 'u-1' }))).toBe(true);
    expect(limiter.hit).toHaveBeenCalledWith('search:user:u-1', 3, 60);
  });

  /** @tc TC-SEC01-002-J09 @story US-SEC01-002 @ac AC-SEC-PLT-18 @subtask ST-SEC01-002-BE-04 In plain words: nobody signed in: the address is the key. */
  it('TC-SEC01-002-J09 counts by address when nobody is signed in', async () => {
    const { guard, limiter } = make('search', []);
    await guard.canActivate(ctx(undefined, '10.9.9.9'));
    expect(limiter.hit).toHaveBeenCalledWith('search:ip:10.9.9.9', 3, 60);
  });

  /** @tc TC-SEC01-002-J10 @story US-SEC01-002 @ac AC-SEC-PLT-18 @subtask ST-SEC01-002-BE-04 In plain words: the call over the limit is refused with 429 RATE_LIMITED and the time to wait. */
  it('TC-SEC01-002-J10 the call over the limit is refused with 429 and the seconds to wait', async () => {
    const { guard } = make('search', [{ allowed: false, retryAfterSeconds: 42 }]);
    await expect(guard.canActivate(ctx({ userId: 'u-1' }))).rejects.toMatchObject({ status: 429, code: 'RATE_LIMITED', details: { retryAfterSeconds: 42 } });
  });

  /** @tc TC-SEC01-002-J11 @story US-SEC01-002 @ac AC-SEC-PLT-18 @subtask ST-SEC01-002-BE-04 In plain words: a route without the mark is not counted. */
  it('TC-SEC01-002-J11 a route without the mark is not counted', async () => {
    const { guard, limiter } = make(undefined, []);
    expect(await guard.canActivate(ctx({ userId: 'u-1' }))).toBe(true);
    expect(limiter.hit).not.toHaveBeenCalled();
  });
});
