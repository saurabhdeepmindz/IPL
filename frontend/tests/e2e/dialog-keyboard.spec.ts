/**
 * @file    dialog-keyboard.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright keyboard journeys of the dialogs of the Administration screens (PA-14, R40 S73). In plain words: in a real browser each dialog is opened from its screen and checked with the keyboard: the first focus is inside, Tab and Shift+Tab stay inside, Escape closes it and the focus is not lost to the page body. Dialogs: unlock confirm, deactivate (with a reason), assign users.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-ADM-01
 * @story          US-ADM01-008
 * @subtask        ST-ADM01-008-FE-03
 * @lld            LLD-EPIC-ADM-01 v0.33 §6.8
 * @lld-file       docs/modules/ADM-A1/lld/EPIC-ADM-01/LLD-EPIC-ADM-01-Users-Roles-and-Permissions-v0.33.md
 * @status         built
 */
import { execSync } from 'node:child_process';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const API = process.env.API_URL ?? 'http://localhost:3100/api/v1';
const SHOTS = process.env.E2E_SHOTS ?? 'test-results/e2e-shots';
const DB = process.env.E2E_DB_EXEC ?? 'docker exec backend-postgres-1 psql -U ams -d ams -c';
const base = 57000 + (Date.now() % 900);
let next = 0;
const newCode = () => String(base + next++ * 3);
const stamp = Date.now().toString(36).slice(-6);
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/dialog-keyboard_${name}.png`, fullPage: true });

async function signIn(page: Page) {
  await page.goto('/login?dev=1');
  await page.getByLabel(/Employee code/).fill('10001');
  await page.getByLabel(/Company/).fill('IPL');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/users/rolemanagement');
  await expect(page.getByTestId('roles-table')).toBeVisible();
}

const bearer = async (request: APIRequestContext) => ({ Authorization: `Bearer ${(await (await request.post(`${API}/dev/sign-in`, { data: { employeeCode: '10001', companyCode: 'IPL' } })).json()).data.accessToken as string}` });
const list = async (request: APIRequestContext, path: string) => (await (await request.get(`${API}${path}`, { headers: await bearer(request) })).json()).data as { items: { id: string; name?: string; isHighest?: boolean }[] };

async function makeUser(request: APIRequestContext, code: string) {
  const dept = (await list(request, '/masters/departments')).items[0];
  const desig = (await list(request, '/masters/designations')).items.find((d) => !d.isHighest)!;
  const res = await request.post(`${API}/users`, {
    headers: { ...(await bearer(request)), 'Idempotency-Key': `dlgkb-${code}` },
    data: { employeeCode: code, fullName: `E2E Keys ${code}`, email: `keys${code}@example.invalid`, departmentId: dept.id, designationId: desig.id, reportingManagerCode: '10001', signIn: 'SSO', companies: [] },
  });
  expect(res.status()).toBe(201);
}

const insideDialog = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));

/** Tab and Shift+Tab many times: the focus must stay in the dialog. */
async function expectKeysStayInside(page: Page) {
  expect(await insideDialog(page), 'the first focus is inside the dialog').toBe(true);
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await insideDialog(page), `after Tab ${i + 1} the focus is inside the dialog`).toBe(true);
  }
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Shift+Tab');
    expect(await insideDialog(page), `after Shift+Tab ${i + 1} the focus is inside the dialog`).toBe(true);
  }
}

/** Escape closes the dialog and the focus is on a control, not lost on the page body. */
async function expectEscapeClosesAndKeepsFocus(page: Page) {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const where = await page.evaluate(() => document.activeElement?.tagName ?? 'none');
  expect(where, 'the focus is not lost on the page body').not.toBe('BODY');
}

const made: string[] = [];

test.describe('Dialogs of the Administration screens can be used with the keyboard (PA-14)', () => {
  test.afterAll(async ({ request }) => {
    for (const code of made) await request.post(`${API}/users/${code}/deactivate`, { headers: await bearer(request), data: { reason: 'OTHER', note: 'End of the journey run' } });
  });

  async function openRowMenu(page: Page, request: APIRequestContext, item: string) {
    const code = newCode();
    made.push(code);
    await makeUser(request, code);
    execSync(`${DB} "update users set status = 'LOCKED' where employee_code = '${code}'"`);
    await signIn(page);
    await page.getByRole('link', { name: 'User Management' }).first().click();
    await page.getByLabel('Search users').filter({ visible: true }).fill(code);
    const row = page.getByRole('row', { name: new RegExp(`E2E Keys ${code}`) });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: `Actions for E2E Keys ${code}` }).click();
    await page.getByRole('menuitem', { name: item }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
  }

  /** @tc TC-ADM01-008-K05 @story US-ADM01-008 @ac AC-US008-01 @subtask ST-ADM01-008-FE-03 */
  test('K05 the Unlock confirm dialog: first focus inside, Tab and Shift+Tab stay inside, Escape closes', async ({ page, request }) => {
    test.fail(true, 'DEF-ADM-003: the shared dialog does not keep Tab inside and loses the focus on close');
    await openRowMenu(page, request, 'Unlock');
    await shot(page, 'unlock-open');
    await expectKeysStayInside(page);
    await expectEscapeClosesAndKeepsFocus(page);
  });

  /** @tc TC-ADM01-008-K06 @story US-ADM01-008 @ac AC-US008-01 @subtask ST-ADM01-008-FE-03 */
  test('K06 the Deactivate dialog (with a reason): first focus inside, Tab and Shift+Tab stay inside, Escape closes', async ({ page, request }) => {
    test.fail(true, 'DEF-ADM-003: the shared dialog does not keep Tab inside and loses the focus on close');
    await openRowMenu(page, request, 'Deactivate');
    await shot(page, 'deactivate-open');
    await expectKeysStayInside(page);
    await expectEscapeClosesAndKeepsFocus(page);
  });

  /** @tc TC-ADM01-013-K07 @story US-ADM01-013 @ac AC-US013-01 @subtask ST-ADM01-013-FE-03 */
  test('K07 the Assign users dialog: first focus inside, Tab and Shift+Tab stay inside, Escape closes', async ({ page, request }) => {
    test.fail(true, 'DEF-ADM-003: the shared dialog does not keep Tab inside and loses the focus on close');
    const name = `E2E ${stamp} keys`;
    await request.post(`${API}/roles`, { headers: await bearer(request), data: { name, description: 'Role for the keyboard journey', status: 'ACTIVE', reason: 'Set-up of the journey' } });
    await signIn(page);
    await page.getByLabel('Search roles').fill(name);
    await page.getByRole('link', { name, exact: true }).first().click();
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await page.getByTestId('roles-assign-button').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await shot(page, 'assign-open');
    await expectKeysStayInside(page);
    await expectEscapeClosesAndKeepsFocus(page);
  });
});
