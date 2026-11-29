/**
 * @file    session-revocation.service.ts
 * @module  UsersModule
 *
 * @description
 * Session revocation service. In plain words: the real SessionRevocationPort; ends every open session of a user when the user is deactivated or locked. It replaces the stand-in of EPIC-ADM-01 (IT-ADM-SES).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-003
 * @subtask        ST-LGN04-003-BE-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { Injectable } from '@nestjs/common';
import { SessionEndService } from '@libs/session';
import { SessionRevocationPort } from './session-revocation.port';

/**
 * SessionRevocationService.
 *
 * In plain words: ends every session of the user, so the next call and the next refresh are refused.
 *
 * @rtm
 *   epics:     EPIC-LGN-04
 *   stories:   US-LGN04-003
 *   workflows: UF-04
 *   frd:       FR-041.5
 *   ac:        AC-US-LGN04-003-01
 *   lld:       LLD-EPIC-LGN-04 v0.2 section 6.0
 */
@Injectable()
export class SessionRevocationService extends SessionRevocationPort {
  constructor(private readonly ender: SessionEndService) {
    super();
  }

  /**
   * endSessions.
   *
   * In plain words: ends every open session of the user with the reason FORCED.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-003
   * @subtask   ST-LGN04-003-BE-02
   * @workflow  UF-04
   * @ac        AC-US-LGN04-003-01
   * @status    built
   *
   * @dependencies SessionEndService.endAllOf
   *
   * @param userId The user id
   */
  async endSessions(userId: string): Promise<void> {
    await this.ender.endAllOf(userId, 'FORCED');
  }
}
