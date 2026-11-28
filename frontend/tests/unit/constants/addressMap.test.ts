/**
 * @file    addressMap.test.ts
 * @module  Tests
 *
 * @description
 * Cases of release R20 (page addresses follow the menu). In plain words: every new address is as agreed, every old address
 * has one case that redirects it to its new address (308, query kept), and the new addresses are never redirected.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-28
 *
 * @source  built outside the LLD (release R20, structure rule F18)
 */

import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { LEGACY_ADDRESSES, legacyTarget, ROUTES } from '@/constants/addressMap';
import { proxy, SESSION_COOKIE } from '@/proxy';

const req = (path: string, cookie?: string) => new NextRequest(`http://localhost:3001${path}`, cookie ? { headers: { cookie } } : undefined);

describe('R20 the address of every page follows the menu (rule F18)', () => {
  it('the new addresses are as agreed by Saurabh on 28 Nov 2026', () => {
    expect(ROUTES.userList).toBe('/users/usermanagement');
    expect(ROUTES.userNew).toBe('/users/usermanagement/new');
    expect(ROUTES.userImport).toBe('/users/usermanagement/import');
    expect(ROUTES.user('10002')).toBe('/users/usermanagement/10002');
    expect(ROUTES.userEdit('10002')).toBe('/users/usermanagement/10002/edit');
    expect(ROUTES.roleList).toBe('/users/rolemanagement');
    expect(ROUTES.roleNew).toBe('/users/rolemanagement/new');
    expect(ROUTES.role('r-1')).toBe('/users/rolemanagement/r-1');
    expect(ROUTES.roleEdit('r-1')).toBe('/users/rolemanagement/r-1/edit');
    expect(ROUTES.permissions).toBe('/users/permissionmanagement');
    expect(ROUTES.opening).toBe('/choose-work/opening');
    expect(ROUTES.dashboard).toBe('/dashboard');
    expect(ROUTES.chooseWork).toBe('/choose-work');
  });

  it('a user key is encoded when it goes into an address', () => {
    expect(ROUTES.user('a b')).toBe('/users/usermanagement/a%20b');
  });

  describe('one case for each old address', () => {
    for (const [from, to] of LEGACY_ADDRESSES) {
      it(`${from} goes to ${to}`, () => {
        expect(legacyTarget(from)).toBe(to);
        const res = proxy(req(`${from}?tab=active`, `${SESSION_COOKIE}=1`));
        expect(res.status).toBe(308);
        expect(res.headers.get('location')).toBe(`http://localhost:3001${to}?tab=active`);
      });
    }
  });

  it('the list of old addresses covers every old page', () => {
    expect(LEGACY_ADDRESSES.map(([from]) => from).sort()).toEqual(
      ['/landing/opening', '/permissions', '/roles', '/roles/:roleId', '/roles/:roleId/edit', '/roles/new', '/users', '/users/:employeeCode', '/users/:employeeCode/edit', '/users/import', '/users/new'].sort(),
    );
  });

  it('a new address is never redirected', () => {
    for (const p of [ROUTES.userList, ROUTES.userNew, ROUTES.userImport, ROUTES.user('10002'), ROUTES.userEdit('10002'), ROUTES.roleList, ROUTES.roleNew, ROUTES.role('r-1'), ROUTES.roleEdit('r-1'), ROUTES.permissions, ROUTES.opening, '/dashboard', '/choose-work', '/landing/finance', '/coming-soon']) {
      expect(legacyTarget(p)).toBeNull();
    }
  });

  it('a signed-out visitor to an old address is sent to the new address first, then to the sign-in page', () => {
    const first = proxy(req('/roles/new'));
    expect(first.status).toBe(308);
    expect(first.headers.get('location')).toBe('http://localhost:3001/users/rolemanagement/new');
    const second = proxy(req('/users/rolemanagement/new'));
    expect(second.status).toBe(307);
    expect(second.headers.get('location')).toBe('http://localhost:3001/login?next=%2Fusers%2Frolemanagement%2Fnew');
  });

  it('API paths are not redirected (the proxy never sees them)', () => {
    expect(legacyTarget('/api/v1/users')).toBeNull();
    expect(legacyTarget('/api/v1/roles/permissions/matrix')).toBeNull();
  });
});
