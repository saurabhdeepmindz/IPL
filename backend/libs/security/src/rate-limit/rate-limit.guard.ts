/**
 * @file    rate-limit.guard.ts
 * @module  SecurityModule
 *
 * @description
 * Rate-limit guard. In plain words: counts the calls of a signed-in user (or of the address when nobody is signed in) on the routes marked `@RateLimited`, with a limit and window taken from the settings; the call over the limit is refused with 429 RATE_LIMITED and the seconds to wait.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-002
 * @subtask        ST-SEC01-002-BE-04
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppException } from '@libs/common';
import { SettingsService } from '@libs/settings';
import { RATE_LIMITED_KEY, RateLimitKind } from './rate-limited.decorator';
import { RateLimiterService } from './rate-limiter.service';

/**
 * RateLimitGuard.
 *
 * In plain words: the counter of the routes marked RateLimited
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-002
 *   ac:        AC-SEC-PLT-18
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly limiter: RateLimiterService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * canActivate.
   *
   * In plain words: reads the kind from the mark, builds the key from the user (or the address), counts the call and refuses the call over the limit.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-002
   * @subtask   ST-SEC01-002-BE-04
   * @ac        AC-SEC-PLT-18
   * @status    built
   *
   * @dependencies Reflector.getAllAndOverride, SettingsService.getNumber, RateLimiterService.hit
   *
   * @param context The call
   * @returns True when the call may go on
   * @throws AppException 429 RATE_LIMITED with details.retryAfterSeconds
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const kind = this.reflector.getAllAndOverride<RateLimitKind | undefined>(RATE_LIMITED_KEY, [context.getHandler(), context.getClass()]);
    if (!kind) return true;
    const req = context.switchToHttp().getRequest<{ user?: { userId?: string }; ip?: string }>();
    const who = req.user?.userId ? `user:${req.user.userId}` : `ip:${req.ip ?? 'unknown'}`;
    const result = await this.limiter.hit(`${kind}:${who}`, this.settings.getNumber(`limit.${kind}.perUser`), this.settings.getNumber(`limit.${kind}.windowSeconds`));
    if (!result.allowed) throw new AppException(429, 'RATE_LIMITED', 'Too many requests. Please wait a moment and try again.', [], { retryAfterSeconds: result.retryAfterSeconds });
    return true;
  }
}
