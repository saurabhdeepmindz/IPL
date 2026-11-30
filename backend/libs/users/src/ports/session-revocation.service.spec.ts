/**
 * @file    session-revocation.service.spec.ts
 * @module  Tests
 *
 * @description
 * Jest case of US-LGN04-003 (the system ends every session of a user on deactivation). In plain words: the real revocation asks the session end service to end every session of the user as forced.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-003
 * @subtask        ST-LGN04-003-BE-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { SessionRevocationService } from './session-revocation.service';

describe('System ends every session of a user on deactivation (US-LGN04-003)', () => {
  /** @tc TC-LGN04-003-J01 @tc TC-LGN04-003-E02 @story US-LGN04-003 @ac AC-US-LGN04-003-01 @subtask ST-LGN04-003-BE-03 In plain words: endSessions ends all the sessions of the user with the reason FORCED. */
  it('TC-LGN04-003-J01 endSessions ends every session of the user as FORCED', async () => {
    const ender = { endAllOf: jest.fn(async () => 2) };
    await new SessionRevocationService(ender as never).endSessions('user-a');
    expect(ender.endAllOf).toHaveBeenCalledWith('user-a', 'FORCED');
  });
});
