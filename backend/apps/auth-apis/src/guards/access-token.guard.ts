/**
 * @file    access-token.guard.ts
 * @module  AuthApisModule
 *
 * @description
 * Access token guard. In plain words: checks the signature and the life of the access token of a call to the session routes and keeps the session id; it accepts the token of a user who must still change a temporary password, so that user can keep the session alive or sign out.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-002
 * @subtask        ST-LGN04-002-BE-01
 * @contract       API-SES-02, API-SES-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AppException, UnauthenticatedAppException } from '@libs/common';
import type { AccessClaims } from '@libs/core';

export type SessionRequest = Request & { session?: { sid: string; userId: string; employeeCode: string } };

/**
 * AccessTokenGuard.
 *
 * In plain words: a valid access token that carries a session id, or 401.
 *
 * @rtm
 *   epics:     EPIC-LGN-04
 *   stories:   US-LGN04-002
 *   workflows: UF-04
 *   frd:       FR-041.5
 *   ac:        AC-US-LGN04-002-03, AC-US-LGN04-002-04
 *   lld:       LLD-EPIC-LGN-04 v0.2 section 6.0
 */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  /**
   * canActivate.
   *
   * @epic      EPIC-LGN-04
   * @story     US-LGN04-002
   * @subtask   ST-LGN04-002-BE-01
   * @ac        AC-US-LGN04-002-03
   * @status    built
   *
   * @dependencies JwtService.verifyAsync
   *
   * @param context The call
   * @returns True when the token is valid
   * @throws UnauthenticatedAppException No valid token with a session id
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<SessionRequest>();
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    let claims: AccessClaims;
    try {
      claims = await this.jwt.verifyAsync<AccessClaims>(token);
    } catch {
      throw new UnauthenticatedAppException('UNAUTHENTICATED', 'Sign in to continue');
    }
    // a development token has no session, so no idle clock: the browser stops watching (409, not 401, so the client does not try to refresh)
    if (!claims.sid) throw new AppException(409, 'NO_SESSION_CLOCK', 'This sign-in has no session clock');
    req.session = { sid: claims.sid, userId: claims.sub, employeeCode: claims.emp };
    return true;
  }
}
