/**
 * @file           common-password.check.spec.ts
 * @module         AuthCoreModule
 *
 * @description
 * Unit tests of the common-password check (Jest). Written before the code. In plain words: a listed password is refused when the setting is on, and the setting decides by environment when it is "auto".
 *
 * @author         Deepmindz AMS team
 * @version        0.1.0
 * @since          2026-11-29
 *
 * @story          US-SEC01-014
 * @subtask        ST-SEC01-014-BE-04
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.17
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/core/src/auth/common-password.check.spec.ts
 * @lld-synced     v0.10
 * @status         built
 */

import { ConfigService } from '@nestjs/config';
import { SettingsService } from '@libs/settings';
import { CommonPasswordCheck } from './common-password.check';

const build = (env: Record<string, string> = {}): CommonPasswordCheck => {
  const config = new ConfigService(env);
  return new CommonPasswordCheck(new SettingsService(config), config);
};

/**
 * @owasp A07 AC-SEC-PLT-52  (SC-A07-07)
 * Supporting unit tests of TC-SEC01-014-S04.
 */
describe('CommonPasswordCheck', () => {
  it('knows a password that is on the list, in any case', () => {
    expect(build().isCommon('password')).toBe(true);
    expect(build().isCommon('PASSWORD')).toBe(true);
    expect(build().isCommon('123456')).toBe(true);
  });

  it('knows a weak password of the supplement that already meets the composition rules', () => {
    expect(build().isCommon('P@ssw0rd')).toBe(true);
    expect(build().isCommon('Welcome@123')).toBe(true);
  });

  it('matches the whole password only: a listed word with other characters is not on the list', () => {
    expect(build().isCommon('Password1!')).toBe(false);
    expect(build().isCommon('Newpass1!')).toBe(false);
    expect(build().isCommon('Test@12345')).toBe(false);
  });

  it('lets a password that is not on the list pass', () => {
    expect(build().isCommon('Zq7!vLm#9xTk')).toBe(false);
    expect(build().isCommon('')).toBe(false);
  });

  it('is off when the setting says false, and on when it says true, in every environment', () => {
    expect(build({ SETTING_PASSWORD_DENYCOMMON: 'false' }).isCommon('password')).toBe(false);
    expect(build({ SETTING_PASSWORD_DENYCOMMON: 'true', APP_ENV: 'production' }).isCommon('password')).toBe(true);
  });

  it('on "auto" is on in development and test and off in production until IPL confirms (L-16, B-14)', () => {
    expect(build({ APP_ENV: 'dev' }).isCommon('password')).toBe(true);
    expect(build({ APP_ENV: 'test' }).isCommon('password')).toBe(true);
    expect(build({}).isCommon('password')).toBe(true);
    expect(build({ APP_ENV: 'production' }).isCommon('password')).toBe(false);
  });
});
