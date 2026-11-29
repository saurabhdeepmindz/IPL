/**
 * @file    cors-options.ts
 * @module  SecurityModule
 *
 * @description
 * Cross-origin rules. In plain words: the origins that may call the API come from the setting CORS_ORIGINS; in production an unset list or a star stops the start; elsewhere an unset list means the local web app only.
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

/** The answer: the allow-list and credentials. */
export interface CorsSettings {
  origin: string[];
  credentials: true;
}

/**
 * CorsOptions.
 *
 * In plain words: the origin allow-list from configuration
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-007
 *   ac:        AC-SEC-PLT-21
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
export class CorsOptions {
  /**
   * fromEnv.
   *
   * In plain words: reads CORS_ORIGINS (comma separated); in production it must be set and must not be a star.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-007
   * @subtask   ST-SEC01-007-BE-02
   * @ac        AC-SEC-PLT-21
   * @status    built
   *
   * @param env The environment (APP_ENV, CORS_ORIGINS)
   * @returns The allow-list and credentials true
   * @throws Error In production the list is not set or is a star
   */
  static fromEnv(env: Record<string, string | undefined>): CorsSettings {
    const raw = env.CORS_ORIGINS?.trim();
    if (env.APP_ENV === 'prod' && (!raw || raw.split(',').some((o) => o.trim() === '*'))) throw new Error('CORS_ORIGINS must be set to the list of web origins in production (a star is not allowed)');
    const origin = (raw ?? 'http://localhost:3001').split(',').map((o) => o.trim()).filter(Boolean);
    return { origin, credentials: true };
  }
}
