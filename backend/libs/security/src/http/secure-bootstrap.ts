/**
 * @file    secure-bootstrap.ts
 * @module  SecurityModule
 *
 * @description
 * Secure start. In plain words: one function that both APIs call at start: trusts one proxy, hides the framework, sets the header set and the cross-origin rules, so the two APIs cannot differ.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-007
 * @subtask        ST-SEC01-007-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import type { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { CorsOptions } from './cors-options';
import { SecurityHeadersMiddleware } from './security-headers.middleware';

/**
 * SecureBootstrap.
 *
 * In plain words: the secure start of both APIs
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-007
 *   ac:        AC-SEC-PLT-20, AC-SEC-PLT-21
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
export class SecureBootstrap {
  /**
   * apply.
   *
   * In plain words: sets proxy trust (decision L-08), hides the framework, registers the header middleware and the cross-origin rules.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-007
   * @subtask   ST-SEC01-007-BE-02
   * @ac        AC-SEC-PLT-20
   * @status    built
   *
   * @param app The application, before it listens
   * @param config The configuration (APP_ENV and CORS_ORIGINS are read from it)
   * @returns The same application
   */
  static apply(app: NestExpressApplication, config: Pick<ConfigService, 'get'>): NestExpressApplication {
    app.set('trust proxy', 1);
    app.set('x-powered-by', false);
    const headers = new SecurityHeadersMiddleware();
    app.use((req: never, res: never, next: never) => headers.use(req, res, next));
    app.enableCors(CorsOptions.fromEnv({ APP_ENV: config.get<string>('APP_ENV'), CORS_ORIGINS: config.get<string>('CORS_ORIGINS') }));
    return app;
  }
}
