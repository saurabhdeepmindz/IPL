/**
 * @file    session-idle.service.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of US-LGN04-002 (the idle clock). In plain words: the idle clock starts with the session, every call restarts it, a session left idle ends and is audited as a time-out, keep-alive restarts it, and the status tells the three times.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-002
 * @subtask        ST-LGN04-002-BE-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { SessionEndService } from './session-end.service';
import { SessionIdleService } from './session-idle.service';
import { ClockRedis, auditStandIn, recordOf, settingsStandIn } from './session.fakes';
import { SessionEndedException } from '@libs/common';

async function make() {
  const redis = new ClockRedis();
  const audit = auditStandIn();
  await redis.setJson('session:sid-1', recordOf(), 28800);
  const ender = new SessionEndService(redis as never, audit as never);
  const idle = new SessionIdleService(redis as never, settingsStandIn as never, ender);
  await idle.start('sid-1');
  return { idle, redis, audit };
}

describe('System keeps an idle clock and ends the session at the time-out (US-LGN04-002)', () => {
  /** @tc TC-LGN04-002-J01 @story US-LGN04-002 @ac AC-US-LGN04-002-01 @subtask ST-LGN04-002-BE-03 In plain words: a call within the idle time restarts the clock. */
  it('TC-LGN04-002-J01 touch within the idle time restarts the clock', async () => {
    const { idle, redis } = await make();
    redis.advance(1000);
    expect(await idle.touch('sid-1')).toBe(true);
    expect(await redis.ttl('idle:sid-1')).toBe(1800);
  });

  /** @tc TC-LGN04-002-J02 @story US-LGN04-002 @ac AC-US-LGN04-002-02 @subtask ST-LGN04-002-BE-03 In plain words: after the idle time the session is ended, audited as a time-out, and the call is refused. */
  it('TC-LGN04-002-J02 touch after the idle time ends the session as TIMED_OUT', async () => {
    const { idle, redis, audit } = await make();
    redis.advance(1801);
    expect(await idle.touch('sid-1')).toBe(false);
    expect(await redis.getJson('session:sid-1')).toBeNull();
    expect(audit.rows[0]).toMatchObject({ reason: 'SESSION_TIMED_OUT' });
  });

  /** @tc TC-LGN04-002-J03 @story US-LGN04-002 @ac AC-US-LGN04-002-03 @subtask ST-LGN04-002-BE-03 In plain words: the status gives the idle time, the warning time and the time left, and does not restart the clock. */
  it('TC-LGN04-002-J03 status gives idleSeconds, warnSeconds and remainingSeconds and does not touch', async () => {
    const { idle, redis } = await make();
    redis.advance(600);
    expect(await idle.status('sid-1')).toEqual({ idleSeconds: 1800, warnSeconds: 300, remainingSeconds: 1200 });
    expect(await redis.ttl('idle:sid-1')).toBe(1200);
  });

  /** @tc TC-LGN04-002-J04 @story US-LGN04-002 @ac AC-US-LGN04-002-04 @subtask ST-LGN04-002-BE-03 In plain words: keep-alive restarts the clock and tells the seconds until the end; on an ended session it answers 401 SESSION_ENDED. */
  it('TC-LGN04-002-J04 keepAlive restarts the clock; on an ended session it throws SESSION_ENDED', async () => {
    const { idle, redis } = await make();
    redis.advance(1700);
    expect(await idle.keepAlive('sid-1')).toEqual({ expiresInSeconds: 1800 });
    redis.advance(1801);
    await expect(idle.keepAlive('sid-1')).rejects.toBeInstanceOf(SessionEndedException);
  });

  /** @tc TC-LGN04-002-J05 @story US-LGN04-002 @ac AC-US-LGN04-002-05 @subtask ST-LGN04-002-BE-03 In plain words: isAlive says whether the session is open and idle-fresh without restarting the clock (the refresh call uses it). */
  it('TC-LGN04-002-J05 isAlive reads without touching and ends a session that timed out', async () => {
    const { idle, redis } = await make();
    redis.advance(900);
    expect(await idle.isAlive('sid-1')).toBe(true);
    expect(await redis.ttl('idle:sid-1')).toBe(900);
    redis.advance(1000);
    expect(await idle.isAlive('sid-1')).toBe(false);
    expect(await redis.getJson('session:sid-1')).toBeNull();
  });
});
