/**
 * @file    session-end-gaps.spec.ts
 * @module  Tests
 *
 * @description
 * Jest case of a gap of the second test-case review (30 Nov 2026). In plain words: ending every session of a user who has none does nothing and is not an error.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-003
 * @subtask        ST-LGN04-003-BE-03
 * @lld            LLD-EPIC-LGN-04 v0.3 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.3.md
 * @status         built
 */
import { SessionEndService } from './session-end.service';
import { ClockRedis, auditStandIn } from './session.fakes';

describe('Sessions of a user who has none (US-LGN04-003)', () => {
  /** @tc TC-LGN04-003-E01 @story US-LGN04-003 @ac AC-US-LGN04-003-01 @subtask ST-LGN04-003-BE-03 */
  it('E01 ending every session of a user with no session answers 0 and writes no audit entry', async () => {
    const redis = new ClockRedis();
    const audit = auditStandIn();
    const service = new SessionEndService(redis as never, audit as never);
    await expect(service.endAllOf('user-none', 'SIGNED_OUT')).resolves.toBe(0);
    expect(audit.rows).toHaveLength(0);
  });
});
