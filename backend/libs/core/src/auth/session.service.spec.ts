/**
 * @file    session.service.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of US-LGN01-003 (System starts the session at sign-in and renews the access token). In plain words: every case is a named todo until /dev writes it first.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-26
 *
 * @story          US-LGN01-003
 * @subtask        ST-LGN01-003-BE-03
 * @lld            LLD-EPIC-LGN-01 v0.5 §10
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-01/LLD-EPIC-LGN-01-Sign-in-v0.5.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-01/pseudo-code/libs/core/src/auth/session.service.spec.ts
 * @lld-synced     v0.5
 * @status         built
 */

import { JwtService } from '@nestjs/jwt';
import { SessionService } from './session.service';
import { SignInAuditWriter } from './sign-in-audit.writer';
import { TokenService } from './token.service';
import { SessionEndedException } from './errors';
import { SessionEndService, SessionIdleService } from '@libs/session';
import { FakeRedis, fakeAuditService } from './auth.fakes';

function build() {
  const redis = new FakeRedis();
  const audit = fakeAuditService();
  const jwt = new JwtService({ secret: 'test-secret' });
  const ender = new SessionEndService(redis as never, audit as never);
  const idle = new SessionIdleService(redis as never, { getNumber: (k: string) => (k === 'session.idleSeconds' ? 1800 : 300) } as never, ender);
  const svc = new SessionService(redis as never, new TokenService(jwt), new SignInAuditWriter(audit as never), idle, ender);
  return { svc, redis, audit, jwt };
}
const user = { id: 'u1', employeeCode: '10002', fullName: 'A. Kumar', departmentId: 'd1' };

describe('System keeps the session and renews the access token (US-LGN01-003)', () => {
  /** @tc TC-LGN01-003-J01 @story US-LGN01-003 @ac AC-US-LGN01-003-01 @subtask ST-LGN01-003-BE-03 */
  it('TC-LGN01-003-J01 a started session gives a 15-minute access token and a rotating 8-hour refresh token stored only as a hash', async () => {
    const { svc, redis, jwt } = build();
    const s = await svc.create(user);
    expect(s.expiresIn).toBe(900);
    expect(s.refreshSeconds).toBe(8 * 3600);
    const claims = jwt.verify(s.accessToken);
    expect(claims.sub).toBe('u1');
    expect(claims.emp).toBe('10002');
    expect(claims.sid).toEqual(expect.any(String));
    expect(claims.exp - claims.iat).toBe(900);
    expect(JSON.stringify([...redis.store.entries()])).not.toContain(s.refreshToken);
  });

  /** @tc TC-LGN01-003-J02 @tc TC-LGN01-003-E02 @story US-LGN01-003 @ac AC-US-LGN01-003-02 @subtask ST-LGN01-003-BE-03 */
  it('TC-LGN01-003-J02 a valid refresh token gives a new access token and a new refresh token; the old one ends the session when used again', async () => {
    const { svc, audit, jwt } = build();
    const s = await svc.create(user);
    const r = await svc.renew(s.refreshToken);
    expect(jwt.verify(r.accessToken).sid).toBe(jwt.verify(s.accessToken).sid);
    expect(r.refreshToken).not.toBe(s.refreshToken);
    await expect(svc.renew(s.refreshToken)).rejects.toBeInstanceOf(SessionEndedException);
    await expect(svc.renew(r.refreshToken)).rejects.toBeInstanceOf(SessionEndedException);
    expect(JSON.stringify(audit.rows)).toContain('SESSION_REUSE');
  });

  it('a missing or unknown refresh token is a 401 SESSION_ENDED', async () => {
    const { svc } = build();
    const e = await svc.renew(undefined).catch((x) => x);
    expect(e).toBeInstanceOf(SessionEndedException);
    expect(e.getStatus()).toBe(401);
    await expect(svc.renew('not-a-token')).rejects.toBeInstanceOf(SessionEndedException);
  });
});

/**
 * Follow-up B23 (R15 S29 Task 5, decision S-3 of US-LGN03-002). In plain words: a user who must change a temporary password keeps that flag through every refresh, so a refreshed token can never open more than the change-password page.
 *
 * @story    US-LGN03-002
 * @subtask  ST-LGN03-002-BE-02
 */
describe('The must-change-password flag survives a refresh (B23)', () => {
  /** @story US-LGN03-002 @ac AC-US-LGN03-002-01 @subtask ST-LGN03-002-BE-02 In plain words: supporting test. A session started for a user who must change the password stores the flag and the first token carries it. */
  it('create stores the flag in the session record and puts it on the first token', async () => {
    const { svc, redis, jwt } = build();
    const s = await svc.create({ ...user, mustChange: true });
    expect(jwt.verify(s.accessToken).mcp).toBe(true);
    const record = [...redis.store.entries()].find(([k]) => k.startsWith('session:'))?.[1];
    expect(JSON.stringify(record)).toContain('"mustChange":true');
  });

  /** @story US-LGN03-002 @ac AC-US-LGN03-002-01 @subtask ST-LGN03-002-BE-02 In plain words: the refreshed token still carries the flag. */
  it('renew puts the flag back on the refreshed token', async () => {
    const { svc, jwt } = build();
    const s = await svc.create({ ...user, mustChange: true });
    const r = await svc.renew(s.refreshToken);
    expect(jwt.verify(r.accessToken).mcp).toBe(true);
    const again = await svc.renew(r.refreshToken);
    expect(jwt.verify(again.accessToken).mcp).toBe(true);
  });

  /** @story US-LGN03-002 @ac AC-US-LGN03-002-01 @subtask ST-LGN03-002-BE-02 In plain words: supporting test. A normal user never gets the flag on a refresh. */
  it('renew adds no flag for a normal user', async () => {
    const { svc, jwt } = build();
    const s = await svc.create(user);
    const r = await svc.renew(s.refreshToken);
    expect(jwt.verify(r.accessToken).mcp).toBeUndefined();
  });
});

describe('The idle clock of a session (US-LGN04-002)', () => {
  /** @tc TC-LGN04-002-J09 @story US-LGN04-002 @ac AC-US-LGN04-002-01 @subtask ST-LGN04-002-BE-03 In plain words: a started session has an idle clock of 30 minutes. */
  it('TC-LGN04-002-J09 create starts the idle clock', async () => {
    const { svc, redis } = build();
    await svc.create(user);
    const idleKeys = [...redis.store.keys()].filter((k) => k.startsWith('idle:'));
    expect(idleKeys).toHaveLength(1);
    expect(await redis.ttl(idleKeys[0])).toBe(1800);
  });

  /** @tc TC-LGN04-002-J10 @story US-LGN04-002 @ac AC-US-LGN04-002-02 @subtask ST-LGN04-002-BE-03 In plain words: a refresh after the idle time is refused: the user was away, so the session is over. */
  it('TC-LGN04-002-J10 renew after the idle time is refused with SESSION_ENDED and audited as a time-out', async () => {
    const { svc, redis, audit } = build();
    const s = await svc.create(user);
    redis.advance(1801);
    await expect(svc.renew(s.refreshToken)).rejects.toBeInstanceOf(SessionEndedException);
    expect(JSON.stringify(audit.rows)).toContain('SESSION_TIMED_OUT');
  });

  /** @tc TC-LGN04-003-J02 @story US-LGN04-003 @ac AC-US-LGN04-003-01 @subtask ST-LGN04-003-BE-03 In plain words: ending every session of a user also removes their idle clocks and refresh values. */
  it('TC-LGN04-003-J02 endAll removes every session, refresh value and idle clock of the user', async () => {
    const { svc, redis } = build();
    const a = await svc.create(user);
    await svc.create(user);
    await svc.endAll('u1');
    expect([...redis.store.keys()].filter((k) => /^(session|idle|refresh|usersessions):/.test(k))).toHaveLength(0);
    await expect(svc.renew(a.refreshToken)).rejects.toBeInstanceOf(SessionEndedException);
  });
});
