/**
 * @file    session.guard.ts
 * @module  SessionModule
 *
 * @description
 * Session guard. In plain words: runs after the sign-in check on every call; a call whose session has ended or been idle too long is refused with 401 SESSION_ENDED, any other call restarts the idle clock.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-002
 * @subtask        ST-LGN04-002-BE-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { SessionEndedException } from '@libs/common';
import { SessionIdleService } from './session-idle.service';

/**
 * SessionGuard.
 *
 * In plain words: the idle check of every call (decision L-01)
 *
 * @rtm
 *   epics:     EPIC-LGN-04
 *   stories:   US-LGN04-002
 *   workflows: UF-04
 *   frd:       FR-041.5
 *   ac:        AC-US-LGN04-002-01, AC-US-LGN04-002-02
 *   lld:       LLD-EPIC-LGN-04 v0.2 section 6.0
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly idle: SessionIdleService) {}

  /**
   * canActivate.
   *
   * In plain words: no user (a public route) or no session id (a development token) passes; otherwise the session must be alive, and the call restarts the idle clock.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-002
   * @subtask   ST-LGN04-002-BE-02
   * @ac        AC-US-LGN04-002-01, AC-US-LGN04-002-02
   * @status    built
   *
   * @dependencies SessionIdleService.touch
   *
   * @param context The call
   * @returns True when the call may go on
   * @throws SessionEndedException The session has ended
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const user = context.switchToHttp().getRequest<{ user?: { sessionId?: string } }>().user;
    if (!user?.sessionId) return true;
    if (!(await this.idle.touch(user.sessionId))) throw new SessionEndedException();
    return true;
  }
}
