/**
 * @file    workspace.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright journey of the workspace switcher (US-LGN05-002). In plain words: a real user with two roles (like R. Sharma) signs in and lands in the first workspace; switches to the other one from the header without signing out; the menu follows; a refresh keeps the workspace; after signing out and in again the company choice opens the last workspace used. A user with one role sees a fixed label.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-002
 * @subtask        ST-LGN05-002-FE-03
 * @lld            LLD-EPIC-LGN-05 v0.1 §10
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @lld-synced     v0.1
 * @status         built
 */

import { expect, test, type Page } from '@playwright/test';
import { AUTH, PASSWORD, grantRoleInDatabase, makeLocalUser, removeMadeUsers, shot, submitPassword, tid } from './helpers/auth-journey';

const ADMIN_API = process.env.E2E_API_URL ?? 'http://localhost:3100/api/v1';

/** Signs in on /login and presses Continue on the company page. */
async function signInAndChoose(page: Page, code: string): Promise<void> {
  await page.goto('/login');
  await submitPassword(page, code, PASSWORD);
  await page.waitForURL('**/choose-work');
  await tid(page, 'choose-company').waitFor();
  await tid(page, 'choose-go').click();
}

/** Signing out: no cookies and nothing kept in the browser (the last workspace is kept in the database, not here). */
async function signOut(page: Page): Promise<void> {
  await page.context().clearCookies();
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

/** The workspace of the session as the AMS API sees it: refreshes the token with the cookie and reads GET /me. */
async function sessionWorkspace(page: Page): Promise<string | null | undefined> {
  const refreshed = await page.request.post(`${AUTH}/auth/refresh`);
  const token = ((await refreshed.json()) as { data: { accessToken: string } }).data.accessToken;
  const me = await page.request.get(`${ADMIN_API}/me`, { headers: { authorization: `Bearer ${token}` } });
  return ((await me.json()) as { data: { context: { workspace?: string | null } | null } }).data.context?.workspace;
}

test.describe('User switches workspace from the header (US-LGN05-002)', () => {
  test.afterAll(() => removeMadeUsers());

  /** @tc TC-LGN05-002-E01 @story US-LGN05-002 @ac AC-US-LGN05-002-01, AC-US-LGN05-002-04 @subtask ST-LGN05-002-FE-03 */
  test('TC-LGN05-002-E01 a two-role user switches workspace without signing out and the menu follows', async ({ page }) => {
    const code = makeLocalUser();
    grantRoleInDatabase(code, 'INITIATOR', 'IPL');
    grantRoleInDatabase(code, 'PROCESSOR', 'IPL');
    await signInAndChoose(page, code);
    await page.waitForURL('**/landing/inbox');
    await expect(tid(page, 'workspace-switcher')).toContainText('Processor');
    expect(await sessionWorkspace(page)).toBe('PROCESSOR');
    await tid(page, 'workspace-switcher').click();
    await expect(tid(page, 'workspace-menu').locator('[data-testid^="workspace-"]')).toHaveCount(2);
    await tid(page, 'workspace-INITIATOR').click();
    await page.waitForURL('**/landing/initiator');
    await expect(tid(page, 'workspace-switcher')).toContainText('Initiator');
    await expect(tid(page, 'landing-placeholder')).toContainText('Initiator Dashboard');
    // the menu holds this workspace's page only, no Administrator items
    await expect(tid(page, 'layout-menu').locator('a')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'User Management' })).toHaveCount(0);
    expect(await sessionWorkspace(page)).toBe('INITIATOR');
    await shot(page, 'TC-LGN05-002-E01_switched');
  });

  /** @tc TC-LGN05-002-E02 @story US-LGN05-002 @ac AC-US-LGN05-002-08 @subtask ST-LGN05-002-FE-03 */
  test('TC-LGN05-002-E02 a refresh keeps the workspace; after signing out and in the company choice opens the last workspace used', async ({ page }) => {
    const code = makeLocalUser();
    grantRoleInDatabase(code, 'INITIATOR', 'IPL');
    grantRoleInDatabase(code, 'PROCESSOR', 'IPL');
    await signInAndChoose(page, code);
    await page.waitForURL('**/landing/inbox');
    await tid(page, 'workspace-switcher').click();
    await tid(page, 'workspace-INITIATOR').click();
    await page.waitForURL('**/landing/initiator');
    await page.reload();
    await expect(tid(page, 'workspace-switcher')).toContainText('Initiator');
    expect(await sessionWorkspace(page)).toBe('INITIATOR');
    await signOut(page);
    await signInAndChoose(page, code);
    await expect(tid(page, 'opening-note')).toContainText('Last workspace you used');
    await page.waitForURL('**/landing/initiator');
    await expect(tid(page, 'workspace-switcher')).toContainText('Initiator');
    await shot(page, 'TC-LGN05-002-E02_last_workspace');
  });

  /** @tc TC-LGN05-002-E03 @story US-LGN05-002 @ac AC-US-LGN05-002-02 @subtask ST-LGN05-002-FE-03 */
  test('TC-LGN05-002-E03 a user with one role sees a fixed label and no list', async ({ page }) => {
    const code = makeLocalUser();
    grantRoleInDatabase(code, 'INITIATOR', 'IPL');
    await signInAndChoose(page, code);
    await page.waitForURL('**/landing/initiator');
    await expect(tid(page, 'workspace-fixed')).toContainText('Initiator');
    await expect(tid(page, 'workspace-switcher')).toHaveCount(0);
  });
});
