/**
 * @file    session-ended.exception.ts
 * @module  CommonModule
 *
 * @description
 * SessionEndedException. In plain words: 401 SESSION_ENDED: the refresh token is missing, used twice, the idle time ran out, or the session is gone. Moved from libs/core to libs/common in S44 so the session library can throw it.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN01-003, US-LGN04-002
 * @subtask        ST-LGN04-002-BE-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { AppException } from './app.exception';

/** 401 SESSION_ENDED: the session has ended (refresh missing or reused, idle time-out, signed out, ended by an administrator). */
export class SessionEndedException extends AppException {
  constructor() {
    super(401, 'SESSION_ENDED', 'The session has ended. Please sign in again');
  }
}
