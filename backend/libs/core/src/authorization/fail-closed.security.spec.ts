/**
 * @file          fail-closed.security.spec.ts
 * @module        Security tests, fail closed
 *
 * @description
 * Fail-closed tests. In plain words: each security check is made to fail on purpose and the request must be refused.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-013
 * @subtask       ST-SEC01-013-BE-01, ST-SEC01-013-BE-05
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.16
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/core/src/authorization/fail-closed.security.spec.ts
 * @lld-synced    v0.10
 * @status        built
 */

import 'reflect-metadata';
import { Reflector } from '@nestjs/core';
import { UnauthenticatedAppException } from '@libs/common';
import { contextFor, FakeCache, FakeCells, FakeRoles, Routes, sessionUser } from './authorization.fakes';
import { CompanyGuard } from './company.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from './permission.guard';
import { PermissionResolver } from './permission-resolver.service';

/**
 * FailClosedTests.
 *
 * In plain words: SC-A04-05: an error inside a security check is a refusal, never an allow. Each check is given a stand-in that fails, and the guard must not let the call go on.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-013
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.16
 * @owasp A04 AC-SEC-PLT-45  (SC-A04-05)
 */
describe('FailClosedTests', () => {
  const boom = new Error('the stand-in fails on purpose');
  const failing = <T>(): jest.Mock<Promise<T>> => jest.fn().mockRejectedValue(boom);
  const audit = { recordRefusal: jest.fn().mockResolvedValue(undefined) };
  /** True when the promise ends in a refusal or an error, false when the call is allowed. */
  const refused = async (promise: Promise<boolean>): Promise<boolean> => {
    try {
      return (await promise) !== true;
    } catch {
      return true;
    }
  };
  const permissionGuard = (resolve: jest.Mock): PermissionGuard => new PermissionGuard(new Reflector(), { resolve } as unknown as PermissionResolver, audit as never);

  /**
   * token_check_error_is_refused.
   *
   * In plain words: the token check, the session user, the permission lookup and the company lookup each fail; the call is never allowed.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-013
   * @subtask   ST-SEC01-013-BE-01
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.16
   * @ac        AC-US-SEC01-013-01
   * @owasp A04 AC-SEC-PLT-45  (SC-A04-05)
   * @tc        TC-SEC01-013-S01
   * @status    built
   */
  it('TC-SEC01-013-S01 token_check_error_is_refused (a failing check never allows the call)', async () => {
    const withToken = { headers: { authorization: 'Bearer some.token.value' } } as Record<string, unknown>;
    const tokenFails = new JwtAuthGuard({ verifyAsync: failing() } as never, { fromClaims: jest.fn() } as never, new Reflector());
    await expect(tokenFails.canActivate(contextFor(Routes.prototype.usersRoute, withToken))).rejects.toBeInstanceOf(UnauthenticatedAppException);
    expect(withToken.user).toBeUndefined();

    const userFactoryFails = new JwtAuthGuard({ verifyAsync: jest.fn().mockResolvedValue({ company: 'IPL' }) } as never, { fromClaims: jest.fn(() => { throw boom; }) } as never, new Reflector());
    await expect(userFactoryFails.canActivate(contextFor(Routes.prototype.usersRoute, { headers: { authorization: 'Bearer a.b.c' } }))).rejects.toBeInstanceOf(UnauthenticatedAppException);

    const lookupFails = permissionGuard(failing());
    const request = { user: sessionUser } as Record<string, unknown>;
    expect(await refused(lookupFails.canActivate(contextFor(Routes.prototype.usersRoute, request)))).toBe(true);
    expect(request.dataScope).toBeUndefined();

    const roles = new FakeRoles();
    jest.spyOn(roles, 'listByUser').mockRejectedValue(boom);
    const realResolver = new PermissionResolver(roles as never, new FakeCells() as never, new FakeCache() as never);
    expect(await refused(new PermissionGuard(new Reflector(), realResolver, audit as never).canActivate(contextFor(Routes.prototype.usersRoute, { user: sessionUser })))).toBe(true);

    const companyLookupFails = new CompanyGuard(new Reflector(), { resolve: failing() } as unknown as PermissionResolver, audit as never);
    const other = { user: sessionUser, query: { companyCode: 'ALL' } } as Record<string, unknown>;
    expect(await refused(companyLookupFails.canActivate(contextFor(Routes.prototype.usersRoute, other)))).toBe(true);
    expect(other.allCompanies).toBeUndefined();

    const auditFails = new PermissionGuard(new Reflector(), { resolve: jest.fn().mockResolvedValue({ allowed: false, scope: null }) } as unknown as PermissionResolver, { recordRefusal: failing() } as never);
    expect(await refused(auditFails.canActivate(contextFor(Routes.prototype.usersRoute, { user: sessionUser })))).toBe(true);
  });
});
