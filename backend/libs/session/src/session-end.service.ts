/**
 * @file    session-end.service.ts
 * @module  SessionModule
 *
 * @description
 * Session end service. In plain words: ends one session for a reason (signed out, timed out or forced), removes everything the session kept and writes one audit entry.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-001, US-LGN04-003
 * @subtask        ST-LGN04-001-BE-02
 * @contract       API-SES-01
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { Injectable } from '@nestjs/common';
import { AuditService } from '@libs/audit';
import { RedisService } from '@libs/infrastructure';
import { idleKey, refreshKey, sessionKey, userSessionsKey } from './session-keys';

/** Why a session ended. */
export type EndReason = 'SIGNED_OUT' | 'TIMED_OUT' | 'FORCED';

interface SessionRecordShape {
  userId: string;
  employeeCode: string;
  company: string;
  refreshHash: string;
}

/**
 * SessionEndService.
 *
 * In plain words: ends a session and says why
 *
 * @rtm
 *   epics:     EPIC-LGN-04
 *   stories:   US-LGN04-001, US-LGN04-003
 *   workflows: UF-04
 *   frd:       FR-041.5
 *   contracts: API-SES-01
 *   ac:        AC-US-LGN04-001-01, AC-US-LGN04-001-02
 *   lld:       LLD-EPIC-LGN-04 v0.2 section 6.0
 */
@Injectable()
export class SessionEndService {
  constructor(
    private readonly redis: RedisService,
    private readonly audit: AuditService,
  ) {}

  /**
   * end.
   *
   * In plain words: removes the session record, its refresh value and its idle clock, forgets the id in the list of the user and writes one audit entry. A session that is already gone is not an error.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-001
   * @subtask   ST-LGN04-001-BE-02
   * @workflow  UF-04
   * @contract  API-SES-01
   * @ac        AC-US-LGN04-001-01, AC-US-LGN04-001-02
   * @lld       LLD-EPIC-LGN-04 v0.2 §6.0
   * @status    built
   *
   * @dependencies RedisService.getJson, RedisService.deleteKey, RedisService.setJson, AuditService.recordChange
   *
   * @param sid The session id
   * @param reason Why it ends
   * @returns True when a session was ended, false when none was found
   */
  async end(sid: string, reason: EndReason): Promise<boolean> {
    const record = await this.redis.getJson<SessionRecordShape>(sessionKey(sid));
    await this.redis.deleteKey(sessionKey(sid));
    await this.redis.deleteKey(idleKey(sid));
    if (!record) return false;
    await this.redis.deleteKey(refreshKey(record.refreshHash));
    const known = (await this.redis.getJson<string[]>(userSessionsKey(record.userId))) ?? [];
    const rest = known.filter((id) => id !== sid);
    if (rest.length) await this.redis.setJson(userSessionsKey(record.userId), rest, 8 * 60 * 60);
    else await this.redis.deleteKey(userSessionsKey(record.userId));
    await this.audit.recordChange({
      actor: record.employeeCode,
      ...(record.company ? { companyCode: record.company } : {}),
      entity: 'Session',
      entityKey: record.employeeCode,
      before: { open: true },
      after: { open: false, reason },
      reason: `SESSION_${reason}`,
    });
    return true;
  }

  /**
   * endByRefresh.
   *
   * In plain words: ends the session that a refresh value (already hashed) belongs to; used by sign-out when the access token has run out.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-001
   * @subtask   ST-LGN04-001-BE-02
   * @contract  API-SES-01
   * @ac        AC-US-LGN04-001-03
   * @status    built
   *
   * @dependencies RedisService.getJson, SessionEndService.end
   *
   * @param refreshHash The hash of the refresh value
   * @param reason Why it ends
   * @returns True when a session was ended
   */
  async endByRefresh(refreshHash: string, reason: EndReason): Promise<boolean> {
    const entry = await this.redis.getJson<{ sid: string }>(refreshKey(refreshHash));
    return entry ? this.end(entry.sid, reason) : false;
  }

  /**
   * endAllOf.
   *
   * In plain words: ends every open session of a user (deactivation, lock, password reset).
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-003
   * @subtask   ST-LGN04-003-BE-02
   * @ac        AC-US-LGN04-003-01
   * @status    built
   *
   * @dependencies RedisService.getJson, SessionEndService.end
   *
   * @param userId The user id
   * @param reason Why they end
   * @returns How many sessions were ended
   */
  async endAllOf(userId: string, reason: EndReason): Promise<number> {
    const known = (await this.redis.getJson<string[]>(userSessionsKey(userId))) ?? [];
    let ended = 0;
    for (const sid of known) if (await this.end(sid, reason)) ended += 1;
    await this.redis.deleteKey(userSessionsKey(userId));
    return ended;
  }
}
