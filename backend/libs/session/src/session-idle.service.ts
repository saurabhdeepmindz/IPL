/**
 * @file    session-idle.service.ts
 * @module  SessionModule
 *
 * @description
 * Session idle service. In plain words: keeps the idle clock of a session in Redis; a call restarts it, and a session left idle past the idle time ends as a time-out.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-002
 * @subtask        ST-LGN04-002-BE-02
 * @contract       API-SES-02, API-SES-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { Injectable } from '@nestjs/common';
import { SessionEndedException } from '@libs/common';
import { RedisService } from '@libs/infrastructure';
import { SettingsService } from '@libs/settings';
import { SessionEndService } from './session-end.service';
import { idleKey, sessionKey } from './session-keys';

/** The idle and warning times and the time left (API-SES-03). */
export interface IdleStatus {
  idleSeconds: number;
  warnSeconds: number;
  remainingSeconds: number;
}

/**
 * SessionIdleService.
 *
 * In plain words: the idle clock of a session
 *
 * @rtm
 *   epics:     EPIC-LGN-04
 *   stories:   US-LGN04-002
 *   workflows: UF-04
 *   frd:       FR-041.5
 *   contracts: API-SES-02, API-SES-03
 *   ac:        AC-US-LGN04-002-01, AC-US-LGN04-002-02, AC-US-LGN04-002-03, AC-US-LGN04-002-04, AC-US-LGN04-002-05
 *   lld:       LLD-EPIC-LGN-04 v0.2 section 6.0
 */
@Injectable()
export class SessionIdleService {
  constructor(
    private readonly redis: RedisService,
    private readonly settings: SettingsService,
    private readonly ender: SessionEndService,
  ) {}

  private idleSeconds(): number {
    return this.settings.getNumber('session.idleSeconds');
  }

  /**
   * start.
   *
   * In plain words: starts the idle clock of a new session.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-002
   * @subtask   ST-LGN04-002-BE-02
   * @ac        AC-US-LGN04-002-01
   * @status    built
   *
   * @dependencies RedisService.setJson, SettingsService.getNumber
   *
   * @param sid The session id
   */
  async start(sid: string): Promise<void> {
    await this.redis.setJson(idleKey(sid), { at: Date.now() }, this.idleSeconds());
  }

  /**
   * isAlive.
   *
   * In plain words: says whether the session is open and not idle past the time, without restarting the clock. A session that has timed out is ended here.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-002
   * @subtask   ST-LGN04-002-BE-02
   * @ac        AC-US-LGN04-002-05
   * @status    built
   *
   * @dependencies RedisService.getJson, RedisService.ttl, SessionEndService.end
   *
   * @param sid The session id
   * @returns True when the session is open and fresh
   */
  async isAlive(sid: string): Promise<boolean> {
    if (!(await this.redis.getJson(sessionKey(sid)))) return false;
    if ((await this.redis.ttl(idleKey(sid))) > 0) return true;
    await this.ender.end(sid, 'TIMED_OUT');
    return false;
  }

  /**
   * touch.
   *
   * In plain words: a call by the user: if the session is alive the idle clock starts again, otherwise the session is ended as a time-out.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-002
   * @subtask   ST-LGN04-002-BE-02
   * @ac        AC-US-LGN04-002-01, AC-US-LGN04-002-02
   * @status    built
   *
   * @dependencies SessionIdleService.isAlive, SessionIdleService.start
   *
   * @param sid The session id
   * @returns True when the call may go on
   */
  async touch(sid: string): Promise<boolean> {
    if (!(await this.isAlive(sid))) return false;
    await this.start(sid);
    return true;
  }

  /**
   * status.
   *
   * In plain words: the idle time, the warning time and the seconds left (API-SES-03). It does not restart the clock, so reading it cannot keep a session open.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-002
   * @subtask   ST-LGN04-002-BE-02
   * @contract  API-SES-03
   * @ac        AC-US-LGN04-002-03
   * @status    built
   *
   * @dependencies SessionIdleService.isAlive, RedisService.ttl, SettingsService.getNumber
   *
   * @param sid The session id
   * @returns The three numbers
   * @throws SessionEndedException The session has ended
   */
  async status(sid: string): Promise<IdleStatus> {
    if (!(await this.isAlive(sid))) throw new SessionEndedException();
    const remaining = await this.redis.ttl(idleKey(sid));
    return { idleSeconds: this.idleSeconds(), warnSeconds: this.settings.getNumber('session.warnSeconds'), remainingSeconds: Math.max(remaining, 0) };
  }

  /**
   * keepAlive.
   *
   * In plain words: the user chose "Stay signed in": the idle clock starts again (API-SES-02).
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-002
   * @subtask   ST-LGN04-002-BE-02
   * @contract  API-SES-02
   * @ac        AC-US-LGN04-002-04
   * @status    built
   *
   * @dependencies SessionIdleService.touch
   *
   * @param sid The session id
   * @returns The seconds until the session would end again
   * @throws SessionEndedException The session has ended
   */
  async keepAlive(sid: string): Promise<{ expiresInSeconds: number }> {
    if (!(await this.touch(sid))) throw new SessionEndedException();
    return { expiresInSeconds: this.idleSeconds() };
  }
}
