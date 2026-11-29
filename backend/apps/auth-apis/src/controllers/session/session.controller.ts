/**
 * @file    session.controller.ts
 * @module  AuthApisModule
 *
 * @description
 * Session controller. In plain words: the three session routes: sign out (API-SES-01), keep the session alive (API-SES-02) and read the idle times (API-SES-03).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-001, US-LGN04-002
 * @subtask        ST-LGN04-001-BE-01
 * @contract       API-SES-01, API-SES-02, API-SES-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { okResponse } from '@libs/common';
import type { AccessClaims } from '@libs/core';
import { TokenService, Public } from '@libs/core';
import { SessionEndService, SessionIdleService } from '@libs/session';
import { AccessTokenGuard, SessionRequest } from '../../guards/access-token.guard';
import { clearRefreshCookie, readRefreshCookie } from '../../utils/session-cookie.util';

@Controller('auth')
export class SessionController {
  constructor(
    private readonly jwt: JwtService,
    private readonly tokens: TokenService,
    private readonly ender: SessionEndService,
    private readonly idle: SessionIdleService,
  ) {}

  /**
   * API-SES-01: ends my session. The session is found by the access token (even one that has run out) or by the refresh cookie; a session that is already gone is treated as signed out.
   *
   * @story US-LGN04-001
   * @ac AC-US-LGN04-001-01, AC-US-LGN04-001-02, AC-US-LGN04-001-03
   */
  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (token) {
      const claims = await this.jwt.verifyAsync<AccessClaims>(token, { ignoreExpiration: true }).catch(() => undefined);
      if (claims?.sid) await this.ender.end(claims.sid, 'SIGNED_OUT');
    }
    const refresh = readRefreshCookie(req);
    if (refresh) await this.ender.endByRefresh(this.tokens.hash(refresh), 'SIGNED_OUT');
    clearRefreshCookie(res);
  }

  /**
   * API-SES-02: "Stay signed in": the idle clock starts again.
   *
   * @story US-LGN04-002
   * @ac AC-US-LGN04-002-04
   */
  @Post('session/keep-alive')
  @HttpCode(200)
  @UseGuards(AccessTokenGuard)
  async keepAlive(@Req() req: SessionRequest) {
    return okResponse(await this.idle.keepAlive((req.session as NonNullable<SessionRequest['session']>).sid));
  }

  /**
   * API-SES-03: the idle time, the warning time and the seconds left. It does not restart the clock.
   *
   * @story US-LGN04-002
   * @ac AC-US-LGN04-002-03
   */
  @Get('session')
  @UseGuards(AccessTokenGuard)
  async session(@Req() req: SessionRequest) {
    return okResponse(await this.idle.status((req.session as NonNullable<SessionRequest['session']>).sid));
  }
}
