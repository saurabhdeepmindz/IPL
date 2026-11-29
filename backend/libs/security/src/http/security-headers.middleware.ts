/**
 * @file    security-headers.middleware.ts
 * @module  SecurityModule
 *
 * @description
 * API security headers. In plain words: sets the same header set on every API response (no sniffing, no framing, no referrer, no caching, transport security) and removes the framework signature.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-007
 * @subtask        ST-SEC01-007-BE-01
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/** The header set of the API (the pages have their own, set by the web application). */
export const API_SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'Cross-Origin-Resource-Policy': 'same-site',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/**
 * SecurityHeadersMiddleware.
 *
 * In plain words: the header set on every API response
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-007
 *   ac:        AC-SEC-PLT-20
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
@Injectable()
export class SecurityHeadersMiddleware implements NestMiddleware {
  /**
   * use.
   *
   * In plain words: sets the header set, removes the framework signature and goes on.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-007
   * @subtask   ST-SEC01-007-BE-01
   * @ac        AC-SEC-PLT-20
   * @status    built
   *
   * @param _req The request
   * @param res The response
   * @param next The next step
   */
  use(_req: Request, res: Response, next: NextFunction): void {
    for (const [name, value] of Object.entries(API_SECURITY_HEADERS)) res.setHeader(name, value);
    res.removeHeader('X-Powered-By');
    next();
  }
}
