/**
 * @file    http-security.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the API header set, the cross-origin rules and the secure start (AC-SEC-PLT-20, 21, 23). In plain words: every API response carries the header set and does not name the framework; the allowed origins come from configuration, an unset list stops the start in production and falls back to the local web app elsewhere; the secure start sets all of it the same way for both APIs.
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

import { CorsOptions } from './cors-options';
import { SecureBootstrap } from './secure-bootstrap';
import { SecurityHeadersMiddleware } from './security-headers.middleware';

describe('API security headers, cross-origin rules and secure start (US-SEC01-007)', () => {
  /** @tc TC-SEC01-007-J01 @story US-SEC01-007 @ac AC-SEC-PLT-20 @subtask ST-SEC01-007-BE-01 In plain words: the middleware sets the header set, removes the framework signature and calls next. */
  it('TC-SEC01-007-J01 the middleware sets the header set, removes the signature and calls next', () => {
    const headers: Record<string, string> = {};
    const res = { setHeader: (k: string, v: string) => (headers[k] = v), removeHeader: jest.fn() };
    const next = jest.fn();
    new SecurityHeadersMiddleware().use({} as never, res as never, next);
    expect(headers).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'same-site',
    });
    expect(headers['Content-Security-Policy']).toContain("default-src 'none'");
    expect(headers['Strict-Transport-Security']).toContain('max-age=');
    expect(res.removeHeader).toHaveBeenCalledWith('X-Powered-By');
    expect(next).toHaveBeenCalled();
  });

  /** @tc TC-SEC01-007-J02 @story US-SEC01-007 @ac AC-SEC-PLT-21 @subtask ST-SEC01-007-BE-02 In plain words: the allow-list comes from CORS_ORIGINS; unset in production stops the start; unset elsewhere uses the local web app. */
  it('TC-SEC01-007-J02 the origins come from configuration; unset stops the start in production', () => {
    expect(CorsOptions.fromEnv({ CORS_ORIGINS: 'https://ams.ipl.example, https://uat.ipl.example', APP_ENV: 'prod' })).toEqual({ origin: ['https://ams.ipl.example', 'https://uat.ipl.example'], credentials: true });
    expect(() => CorsOptions.fromEnv({ APP_ENV: 'prod' })).toThrow(/CORS_ORIGINS/);
    expect(() => CorsOptions.fromEnv({ APP_ENV: 'prod', CORS_ORIGINS: '*' })).toThrow(/CORS_ORIGINS/);
    expect(CorsOptions.fromEnv({ APP_ENV: 'test' })).toEqual({ origin: ['http://localhost:3001'], credentials: true });
  });

  /** @tc TC-SEC01-007-J03 @story US-SEC01-007 @ac AC-SEC-PLT-20 @subtask ST-SEC01-007-BE-02 In plain words: the secure start sets the proxy trust, the middleware and the cross-origin rules on the application. */
  it('TC-SEC01-007-J03 the secure start applies proxy trust, the middleware and the cross-origin rules', () => {
    const app = { set: jest.fn(), use: jest.fn(), enableCors: jest.fn() };
    const config = { get: (k: string) => ({ APP_ENV: 'test', CORS_ORIGINS: 'http://localhost:3001' })[k] };
    expect(SecureBootstrap.apply(app as never, config as never)).toBe(app);
    expect(app.set).toHaveBeenCalledWith('trust proxy', 1);
    expect(app.set).toHaveBeenCalledWith('x-powered-by', false);
    expect(app.use).toHaveBeenCalledTimes(1);
    expect(app.enableCors).toHaveBeenCalledWith({ origin: ['http://localhost:3001'], credentials: true });
  });
});
