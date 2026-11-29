/**
 * @file    session.guard.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the session guard (US-LGN04-002). In plain words: a call with a live session passes and restarts the idle clock; a call whose session is gone or idle is refused with 401 SESSION_ENDED; a call with no session id (a development token) or no user passes.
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

import { SessionEndedException } from '@libs/common';
import { SessionGuard } from './session.guard';

const ctx = (user: unknown) => ({ switchToHttp: () => ({ getRequest: () => ({ user }) }) }) as never;

describe('SessionGuard (US-LGN04-002)', () => {
  /** @tc TC-LGN04-002-J06 @story US-LGN04-002 @ac AC-US-LGN04-002-01 @subtask ST-LGN04-002-BE-03 In plain words: a live session passes. */
  it('TC-LGN04-002-J06 a call with a live session passes and touches it', async () => {
    const idle = { touch: jest.fn(async () => true) };
    expect(await new SessionGuard(idle as never).canActivate(ctx({ sessionId: 'sid-1' }))).toBe(true);
    expect(idle.touch).toHaveBeenCalledWith('sid-1');
  });

  /** @tc TC-LGN04-002-J07 @story US-LGN04-002 @ac AC-US-LGN04-002-02 @subtask ST-LGN04-002-BE-03 In plain words: an ended or idle session is refused. */
  it('TC-LGN04-002-J07 a call whose session has ended is refused with SESSION_ENDED', async () => {
    const idle = { touch: jest.fn(async () => false) };
    await expect(new SessionGuard(idle as never).canActivate(ctx({ sessionId: 'sid-1' }))).rejects.toBeInstanceOf(SessionEndedException);
  });

  /** @tc TC-LGN04-002-J08 @story US-LGN04-002 @ac AC-US-LGN04-002-01 @subtask ST-LGN04-002-BE-03 In plain words: no user (a public route) or no session id (a development token) passes. */
  it('TC-LGN04-002-J08 no user or no session id passes without touching', async () => {
    const idle = { touch: jest.fn() };
    const guard = new SessionGuard(idle as never);
    expect(await guard.canActivate(ctx(undefined))).toBe(true);
    expect(await guard.canActivate(ctx({}))).toBe(true);
    expect(idle.touch).not.toHaveBeenCalled();
  });
});
