/**
 * @file    address-redirects.spec.ts
 * @module  Tests
 *
 * @description
 * Journey of release R20 (page addresses follow the menu). In plain words: every old page address answers with a permanent
 * redirect (308) to its new address, and the query is kept; a new address is not redirected.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-28
 *
 * @source  built outside the LLD (release R20, structure rule F18)
 */

import { expect, test } from '@playwright/test';

const OLD_TO_NEW: Array<[string, string]> = [
  ['/users', '/users/usermanagement'],
  ['/users/new', '/users/usermanagement/new'],
  ['/users/import', '/users/usermanagement/import'],
  ['/users/10002', '/users/usermanagement/10002'],
  ['/users/10002/edit', '/users/usermanagement/10002/edit'],
  ['/roles', '/users/rolemanagement'],
  ['/roles/new', '/users/rolemanagement/new'],
  ['/roles/r1', '/users/rolemanagement/r1'],
  ['/roles/r1/edit', '/users/rolemanagement/r1/edit'],
  ['/permissions', '/users/permissionmanagement'],
  ['/landing/opening', '/choose-work/opening'],
];

test.describe('R20 old page addresses redirect to the new ones', () => {
  for (const [from, to] of OLD_TO_NEW) {
    test(`${from} answers 308 to ${to}`, async ({ request }) => {
      const res = await request.get(`${from}?tab=active`, { maxRedirects: 0, headers: { cookie: 'ams_session=1' } });
      expect(res.status()).toBe(308);
      expect(String(res.headers()['location']).replace(/^https?:\/\/[^/]+/, '')).toBe(`${to}?tab=active`);
    });
  }

  test('a new address is not redirected by the address rule', async ({ request }) => {
    const res = await request.get('/users/usermanagement', { maxRedirects: 0, headers: { cookie: 'ams_session=1' } });
    expect(res.status()).not.toBe(308);
  });
});
