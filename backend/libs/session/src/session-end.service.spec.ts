/**
 * @file    session-end.service.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of US-LGN04-001 (the system ends a session). In plain words: ending a session removes the record, the refresh value and the idle clock, forgets it in the list of the user, writes one audit entry with the reason, and an unknown session is not an error.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-001
 * @subtask        ST-LGN04-001-BE-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { SessionEndService } from './session-end.service';
import { ClockRedis, auditStandIn, recordOf } from './session.fakes';

async function make() {
  const redis = new ClockRedis();
  const audit = auditStandIn();
  await redis.setJson('session:sid-1', recordOf(), 1000);
  await redis.setJson('refresh:rh-1', { sid: 'sid-1', used: false }, 1000);
  await redis.setJson('idle:sid-1', { at: 0 }, 1800);
  await redis.setJson('usersessions:user-a', ['sid-0', 'sid-1'], 1000);
  return { service: new SessionEndService(redis as never, audit as never), redis, audit };
}

describe('System ends a session (US-LGN04-001)', () => {
  /** @tc TC-LGN04-001-J01 @story US-LGN04-001 @ac AC-US-LGN04-001-01 @subtask ST-LGN04-001-BE-03 In plain words: ending a session removes everything it kept and writes one audit entry with the reason. */
  it('TC-LGN04-001-J01 end removes the record, the refresh value and the idle clock, forgets the id and audits the reason', async () => {
    const { service, redis, audit } = await make();
    expect(await service.end('sid-1', 'SIGNED_OUT')).toBe(true);
    expect(await redis.getJson('session:sid-1')).toBeNull();
    expect(await redis.getJson('refresh:rh-1')).toBeNull();
    expect(await redis.getJson('idle:sid-1')).toBeNull();
    expect(await redis.getJson('usersessions:user-a')).toEqual(['sid-0']);
    expect(audit.rows).toHaveLength(1);
    expect(audit.rows[0]).toMatchObject({ actor: '10234', entity: 'Session', entityKey: '10234', companyCode: 'IPL', reason: 'SESSION_SIGNED_OUT' });
  });

  /** @tc TC-LGN04-001-J02 @tc TC-LGN04-001-E02 @tc TC-LGN04-001-E01 @story US-LGN04-001 @ac AC-US-LGN04-001-02 @subtask ST-LGN04-001-BE-03 In plain words: a session that is already gone is not an error and writes nothing. */
  it('TC-LGN04-001-J02 ending a session that is gone does nothing and writes no audit entry', async () => {
    const { service, audit } = await make();
    expect(await service.end('sid-unknown', 'SIGNED_OUT')).toBe(false);
    expect(audit.rows).toHaveLength(0);
  });

  /** @tc TC-LGN04-001-J03 @story US-LGN04-001 @ac AC-US-LGN04-001-03 @subtask ST-LGN04-001-BE-03 In plain words: a refresh value is enough to end its session when the access token has already run out. */
  it('TC-LGN04-001-J03 endByRefresh finds the session of a refresh value and ends it', async () => {
    const { service, redis } = await make();
    expect(await service.endByRefresh('rh-1', 'SIGNED_OUT')).toBe(true);
    expect(await redis.getJson('session:sid-1')).toBeNull();
    expect(await service.endByRefresh('rh-none', 'SIGNED_OUT')).toBe(false);
  });
});
