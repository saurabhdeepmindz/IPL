/**
 * @file    session.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright journeys of the session (US-LGN04-004 to 006). In plain words: signing out from the profile menu ends the session on the server and shows the signed-out page; a session idle past the time ends and shows the session-ended page; five minutes before the end a warning shows and Stay signed in restarts the clock; a sign-out in one tab signs out the other tab.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004, US-LGN04-005, US-LGN04-006
 * @subtask        ST-LGN04-004-FE-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.2
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @lld-synced     v0.2
 * @status         built
 */

import { expect, test, type Page } from '@playwright/test';
import { PASSWORD, grantRoleInDatabase, makeLocalUser, removeMadeUsers, shot, submitPassword, tid } from './helpers/auth-journey';
import { idleStatus, killIdle, sessionOf, setIdle, traceCalls } from './helpers/session-journey';

/** Signs in on /login and presses Continue on the company page; the Initiator dashboard opens. */
async function signedInUser(page: Page): Promise<string> {
  const code = makeLocalUser();
  grantRoleInDatabase(code, 'INITIATOR', 'IPL');
  await page.goto('/login');
  await submitPassword(page, code, PASSWORD);
  await page.waitForURL('**/choose-work');
  await tid(page, 'choose-company').waitFor();
  await tid(page, 'choose-go').click();
  await page.waitForURL('**/landing/initiator');
  return code;
}

test.describe('User signs out, times out and is warned (US-LGN04-004 to 006)', () => {
  test.afterAll(() => removeMadeUsers());

  /** @tc TC-LGN04-006-E01 @story US-LGN04-006 @ac AC-US-LGN04-006-01, AC-US-LGN04-006-02 @subtask ST-LGN04-006-FE-03 */
  test('TC-LGN04-006-E01 Sign out in the profile menu ends the session on the server and shows the signed-out page', async ({ page, context, playwright }) => {
    await signedInUser(page);
    const refresh = (await context.cookies()).find((c) => c.name === 'ams_refresh');
    expect(refresh).toBeTruthy();
    await tid(page, 'layout-profile').click();
    await tid(page, 'layout-sign-out').click();
    await page.waitForURL('**/signed-out');
    await expect(tid(page, 'signed-out')).toContainText('You have signed out');
    // the old refresh cookie is dead on the server, not only removed from the browser
    const other = await playwright.request.newContext();
    const res = await other.post(`${process.env.AUTH_API_URL ?? 'http://localhost:3200/api/v1'}/auth/refresh`, { headers: { Cookie: `ams_refresh=${refresh?.value}` } });
    expect(res.status()).toBe(401);
    await other.dispose();
    await shot(page, 'TC-LGN04-006-E01_signed_out');
  });

  /** @tc TC-LGN04-005-E01 @story US-LGN04-005 @ac AC-US-LGN04-005-01, AC-US-LGN04-005-03 @subtask ST-LGN04-005-FE-03 */
  test('TC-LGN04-005-E01 a session idle past the time ends and the next page shows "Your session has ended"', async ({ page }) => {
    await signedInUser(page);
    const { sid } = await sessionOf(page);
    killIdle(sid);
    const trace = traceCalls(page);
    await page.reload();
    await tid(page, 'session-ended').waitFor({ timeout: 20_000 }).catch(() => trace.failWith(`the session-ended page did not show; the page is on ${page.url()}`));
    await expect(tid(page, 'session-ended')).toContainText('Your session has ended');
    await expect(tid(page, 'session-ended-sign-in')).toHaveAttribute('href', '/login?reason=expired');
    await shot(page, 'TC-LGN04-005-E01_session_ended');
  });

  /** @tc TC-LGN04-004-E01 @story US-LGN04-004 @ac AC-US-LGN04-004-01, AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-03 */
  test('TC-LGN04-004-E01 five minutes before the end the warning shows and Stay signed in restarts the clock', async ({ page }) => {
    await signedInUser(page);
    const { token, sid } = await sessionOf(page);
    setIdle(sid, 290);
    await page.reload();
    const dialog = tid(page, 'session-warning');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Are you still there?');
    await shot(page, 'TC-LGN04-004-E01_warning');
    await tid(page, 'session-stay').click();
    await expect(dialog).toBeHidden();
    expect((await idleStatus(page, token)).remainingSeconds).toBeGreaterThan(1700);
  });

  /** @tc TC-LGN04-006-E02 @story US-LGN04-006 @ac AC-US-LGN04-006-03 @subtask ST-LGN04-006-FE-03 */
  test('TC-LGN04-006-E02 a sign-out in one tab signs out the other tab', async ({ page, context }) => {
    await signedInUser(page);
    const second = await context.newPage();
    await second.goto('/landing/initiator');
    await expect(tid(second, 'layout-menu')).toBeVisible();
    await tid(page, 'layout-profile').click();
    await tid(page, 'layout-sign-out').click();
    await page.waitForURL('**/signed-out');
    await second.waitForURL('**/signed-out');
    await expect(tid(second, 'signed-out')).toBeVisible();
  });
});
