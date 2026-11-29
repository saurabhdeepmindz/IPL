/**
 * @file          common-password.check.ts
 * @module        AuthCoreModule
 *
 * @description
 * Common-password check. In plain words: refuses a new password that is on a local list of common passwords.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-014
 * @subtask       ST-SEC01-014-BE-04
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.17
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/core/src/auth/common-password.check.ts
 * @lld-synced    v0.10
 * @status        built
 */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SettingsService } from '@libs/settings';
import { COMMON_PASSWORDS } from './common-passwords';

/** Development and test environments: the rule is on there when the setting says "auto". */
const OPEN_ENVIRONMENTS = ['dev', 'test'];

/**
 * CommonPasswordCheck.
 *
 * In plain words: says whether a password is on the local list of common passwords; the list stays inside AMS and no outside call is made.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-014
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.17
 * @owasp A07 AC-SEC-PLT-52  (SC-A07-07)
 */
@Injectable()
export class CommonPasswordCheck {
  constructor(
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {}

  /**
   * isCommon.
   *
   * In plain words: true when the rule is on and the password (in lower case) is on the list exactly.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-014
   * @subtask   ST-SEC01-014-BE-04
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.17
   * @ac        AC-US-SEC01-014-04
   * @owasp A07 AC-SEC-PLT-52  (SC-A07-07)
   * @status    built
   *
   * @dependencies SettingsService.get, ConfigService.get, COMMON_PASSWORDS
   *
   * @returns boolean
   */
  isCommon(password: string): boolean {
    if (!this.enabled() || !password) return false;
    return COMMON_PASSWORDS.has(password.toLowerCase());
  }

  /** The setting `password.denyCommon`: true, false, or auto (on in development and test, off in production until IPL confirms). */
  private enabled(): boolean {
    const value = this.settings.get('password.denyCommon');
    if (value === 'true') return true;
    if (value === 'false') return false;
    return OPEN_ENVIRONMENTS.includes(this.config.get<string>('APP_ENV') ?? 'dev');
  }
}
