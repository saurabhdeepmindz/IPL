/**
 * @file    wf-uf-04.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright workflow journey WF-UF-04 (US-LGN04-007). In plain words: the whole session story of one user: sign in, get the warning, stay signed in, let the session time out, sign in again, sign out and see the signed-out page.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-007
 * @subtask        ST-LGN04-007-IN-02
 * @workflow       UF-04
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.2
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @lld-synced     v0.2
 * @status         built
 */

import { expect, test, type Page } from '@playwright/test';
import { PASSWORD, grantRoleInDatabase, makeLocalUser, removeMadeUsers, submitPassword, tid } from '../helpers/auth-journey';
import { killIdle, sessionOf, setIdle, traceCalls } from '../helpers/session-journey';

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

test.describe('WF-UF-04 Session time-out and sign-out (US-LGN04-007)', () => {
  test.afterAll(() => removeMadeUsers());

  /** @tc TC-LGN04-007-E02 @tc TC-LGN04-007-J01 @story US-LGN04-007 @ac AC-US-LGN04-007-02 @subtask ST-LGN04-007-IN-02 */
  test('TC-LGN04-007-E02 warning, stay, time-out, sign in again, sign out', async ({ page }) => {
    const code = await signedInUser(page);
    // 1. five minutes before the end: the warning; Stay signed in
    let session = await sessionOf(page);
    setIdle(session.sid, 280);
    await page.reload();
    await expect(tid(page, 'session-warning')).toBeVisible();
    await tid(page, 'session-stay').click();
    await expect(tid(page, 'session-warning')).toBeHidden();
    // 2. the idle time runs out: the session-ended page
    session = await sessionOf(page);
    killIdle(session.sid);
    const trace = traceCalls(page);
    await page.reload();
    await tid(page, 'session-ended').waitFor({ timeout: 20_000 }).catch(() => trace.failWith(`the session-ended page did not show; the page is on ${page.url()}`));
    // 3. sign in again with the same password: a new working session (the browser remembers the company, so the dashboard opens)
    await tid(page, 'session-ended-sign-in').click();
    await submitPassword(page, code, PASSWORD);
    await page.waitForURL('**/landing/initiator');
    // 4. sign out from the profile menu
    await tid(page, 'layout-profile').click();
    await tid(page, 'layout-sign-out').click();
    await page.waitForURL('**/signed-out');
    await expect(tid(page, 'signed-out')).toContainText('You have signed out');
  });
});
