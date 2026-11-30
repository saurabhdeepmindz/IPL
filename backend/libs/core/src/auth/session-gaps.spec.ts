/**
 * @file    session-gaps.spec.ts
 * @module  AuthModule
 *
 * @description
 * Jest cases of three Login gaps of the third test-case review (30 Nov 2026). In plain words: when Redis cannot be reached the refresh call and the session check fail closed (503, the call never goes on and nothing new is opened), and the idle and warning times come from the settings so a new value is used by the next session.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-002
 * @subtask        ST-LGN04-002-BE-03
 * @lld            LLD-EPIC-LGN-04 v0.3 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.3.md
 * @status         built
 */
import { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CacheUnavailableException } from '@libs/infrastructure';
import { SessionEndService, SessionGuard, SessionIdleService } from '@libs/session';
import { ClockRedis, auditStandIn } from '../../../session/src/session.fakes';
import { FakeRedis, fakeAuditService } from './auth.fakes';
import { SessionService } from './session.service';
import { SignInAuditWriter } from './sign-in-audit.writer';
import { TokenService } from './token.service';

/** A store whose every call fails the way the real Redis service fails when it cannot be reached. */
class DownRedis {
  async getJson(): Promise<never> {
    throw new CacheUnavailableException();
  }
  async setJson(): Promise<never> {
    throw new CacheUnavailableException();
  }
  async ttl(): Promise<never> {
    throw new CacheUnavailableException();
  }
  async deleteKey(): Promise<never> {
    throw new CacheUnavailableException();
  }
}

const settingsOf = (idle: number, warn: number) => ({ getNumber: (k: string) => (k === 'session.idleSeconds' ? idle : warn) });
const user = { id: 'u1', employeeCode: '10002', fullName: 'A. Kumar', departmentId: 'd1' };

describe('Redis is not available (US-LGN01-003, US-LGN04-002)', () => {
  /** @tc TC-LGN01-003-E03 @story US-LGN01-003 @ac AC-US-LGN01-003-02 @subtask ST-LGN01-003-BE-03 */
  it('E03 a refresh while Redis is down fails with 503 and opens no session', async () => {
    const live = new FakeRedis();
    const jwt = new JwtService({ secret: 'test-secret' });
    const audit = fakeAuditService();
    const make = (redis: unknown) => {
      const ender = new SessionEndService(redis as never, audit as never);
      const idle = new SessionIdleService(redis as never, settingsOf(1800, 300) as never, ender);
      return new SessionService(redis as never, new TokenService(jwt), new SignInAuditWriter(audit as never), idle, ender);
    };
    const first = await make(live).create(user);
    const keysBefore = live.store.size;
    const error = await make(new DownRedis()).renew(first.refreshToken).catch((e) => e);
    expect(error).toBeInstanceOf(CacheUnavailableException);
    expect(error.getStatus()).toBe(503);
    expect(live.store.size).toBe(keysBefore);
  });

  /** @tc TC-LGN04-002-E03 @story US-LGN04-002 @ac AC-US-LGN04-002-02 @subtask ST-LGN04-002-BE-03 */
  it('E03 the session check fails closed: the call never goes on while Redis is down', async () => {
    const ender = new SessionEndService(new DownRedis() as never, auditStandIn() as never);
    const guard = new SessionGuard(new SessionIdleService(new DownRedis() as never, settingsOf(1800, 300) as never, ender));
    const context = { switchToHttp: () => ({ getRequest: () => ({ user: { sessionId: 's1' } }) }) } as unknown as ExecutionContext;
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(CacheUnavailableException);
  });
});

describe('Idle and warning times come from the settings (US-LGN04-002)', () => {
  /** @tc TC-LGN04-002-E02 @story US-LGN04-002 @ac AC-US-LGN04-002-03 @subtask ST-LGN04-002-BE-03 */
  it('E02 a changed setting gives the next session the new idle and warning times', async () => {
    const redis = new ClockRedis();
    const ender = new SessionEndService(redis as never, auditStandIn() as never);
    const record = { userId: 'user-a', employeeCode: '10234', departmentId: null, company: 'IPL', refreshHash: 'rh-1' };
    await redis.setJson('session:s-old', record, 3600);
    await redis.setJson('session:s-new', record, 3600);
    const before = new SessionIdleService(redis as never, settingsOf(1800, 300) as never, ender);
    await before.start('s-old');
    expect(await redis.ttl('idle:s-old')).toBe(1800);
    const after = new SessionIdleService(redis as never, settingsOf(900, 120) as never, ender);
    await after.start('s-new');
    expect(await redis.ttl('idle:s-new')).toBe(900);
    const status = await after.status('s-new');
    expect(status).toMatchObject({ idleSeconds: 900, warnSeconds: 120 });
  });
});
