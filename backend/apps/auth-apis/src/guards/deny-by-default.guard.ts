/**
 * @file    deny-by-default.guard.ts
 * @module  AuthApisModule
 *
 * @description
 * Deny-by-default guard of the Auth API. In plain words: every route of the Auth API must say how it is protected: marked @Public (it is meant to be open) or carrying a guard of its own (@UseGuards); a route that says neither is refused with 401. The AMS API has the same rule through its global guards. (The LLD option A, importing the whole AuthorizationModule, would have made the session status route restart the idle clock and refused the sign-out of a user who must still change a temporary password; this small guard gives the same rule without those side effects.)
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-001
 * @subtask        ST-SEC01-001-BE-06
 * @lld            LLD-EPIC-SEC-01 v0.4 §6.1
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.4.md
 * @status         built
 */

import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UnauthenticatedAppException } from '@libs/common';
import { PUBLIC_ROUTE_KEY } from '@libs/core';

/**
 * DenyByDefaultGuard.
 *
 * In plain words: lets a route through only when it is marked public or has a guard of its own.
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-001
 *   ac:        AC-SEC-PLT-01
 *   lld:       LLD-EPIC-SEC-01 v0.4 section 6.1
 */
@Injectable()
export class DenyByDefaultGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  /**
   * canActivate.
   *
   * In plain words: public or own guard: pass; neither: 401.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-001
   * @subtask   ST-SEC01-001-BE-06
   * @ac        AC-SEC-PLT-01
   * @status    built
   *
   * @dependencies Reflector.getAllAndOverride
   *
   * @param context The call
   * @returns True when the route says how it is protected
   * @throws UnauthenticatedAppException The route is neither public nor guarded
   */
  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE_KEY, targets) === true) return true;
    const own = [...((Reflect.getMetadata('__guards__', context.getClass()) as unknown[]) ?? []), ...((Reflect.getMetadata('__guards__', context.getHandler()) as unknown[]) ?? [])];
    if (own.length > 0) return true;
    throw new UnauthenticatedAppException('UNAUTHENTICATED', 'Sign in to continue');
  }
}
