/**
 * @file    script-string.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright security test of output encoding (AC-SEC-PLT-13). In plain words: a user whose name is a script or markup string is opened in the user screens; the text is shown as plain text and no script runs.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-003
 * @subtask        ST-SEC01-003-FE-02
 * @lld            LLD-EPIC-SEC-01 v0.3 §6.3
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @lld-synced     v0.3
 * @status         built
 */

import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const API = process.env.API_URL ?? 'http://localhost:3100/api/v1';
const STRINGS = ['<script>window.__xss = 1</script>', '<img src=x onerror="window.__xss = 2">', '"><svg onload="window.__xss = 3">'];

const bearer = async (request: APIRequestContext) => ({ Authorization: `Bearer ${(await (await request.post(`${API}/dev/sign-in`, { data: { employeeCode: '10001', companyCode: 'IPL' } })).json()).data.accessToken as string}` });
const list = async (request: APIRequestContext, path: string) => (await (await request.get(`${API}${path}`, { headers: await bearer(request) })).json()).data.items as { id?: string; roleId?: string; name: string; isHighest?: boolean }[];

async function signIn(page: Page) {
  await page.goto('/login?dev=1');
  await page.getByLabel(/Employee code/).fill('10001');
  await page.getByLabel(/Company/).fill('IPL');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/users/rolemanagement');
}

test.describe('Free text is shown as text (US-SEC01-003)', () => {
  /** @tc TC-SEC01-003-S01 @story US-SEC01-003 @ac AC-SEC-PLT-13 @subtask ST-SEC01-003-FE-02 In plain words: script and markup strings in the name of a user are shown as text on the detail page and in the list, and no script runs. */
  test('TC-SEC01-003-S01 script and markup strings are shown as plain text and nothing runs', async ({ page, request }) => {
    const dept = (await list(request, '/masters/departments'))[0];
    const desig = (await list(request, '/masters/designations')).find((d) => !d.isHighest)!;
    const role = (await list(request, '/roles')).find((r) => r.name === 'Initiator')!;
    const base = 52000 + (Date.now() % 4000);
    const made: { code: string; text: string }[] = [];
    for (const [i, text] of STRINGS.entries()) {
      const code = String(base + i * 1000);
      const res = await request.post(`${API}/users`, {
        headers: { ...(await bearer(request)), 'Idempotency-Key': `xss-${code}` },
        data: { employeeCode: code, fullName: text, email: `xss${code}@example.invalid`, mobile: '9876543210', departmentId: dept.id, designationId: desig.id, reportingManagerCode: '10001', signIn: 'SSO', companies: [{ companyCode: 'IPL', roleIds: [role.roleId ?? role.id], validFrom: '2026-01-01' }] },
      });
      expect(res.status(), `create ${text}`).toBe(201);
      made.push({ code, text });
    }
    await page.addInitScript(() => {
      (window as unknown as { __xss?: number }).__xss = undefined;
    });
    await signIn(page);
    for (const { code, text } of made) {
      // in-app navigation (the development sign-in has no session to refresh, so a full page load would end it)
      await page.getByTestId('layout-menu').getByRole('link', { name: 'User Management' }).click();
      await page.getByLabel('Search users').filter({ visible: true }).fill(code);
      await expect(page.getByRole('link', { name: code, exact: true })).toBeVisible();
      expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss), `list ${text}`).toBeUndefined();
      await page.getByRole('link', { name: code, exact: true }).click();
      await expect(page.getByTestId('user-overview').filter({ visible: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: text })).toBeVisible();
      expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss), `detail ${text}`).toBeUndefined();
    }
    for (const { code } of made) await request.post(`${API}/users/${code}/deactivate`, { headers: await bearer(request), data: { reason: 'OTHER', note: 'Security journey' } });
  });
});
