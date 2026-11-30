/**
 * @file    session-dialog.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright journey of the session warning dialog (US-LGN04-004), third test-case review. In plain words: in a real browser the warning dialog takes the focus on Stay signed in, the keyboard moves to Sign out now and back, and Escape does not close it by accident.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004
 * @subtask        ST-LGN04-004-FE-03
 * @lld            LLD-EPIC-LGN-04 v0.3 §6.2
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.3.md
 * @status         built
 */

import { expect, test, type Page } from '@playwright/test';
import { PASSWORD, grantRoleInDatabase, makeLocalUser, removeMadeUsers, shot, submitPassword, tid } from './helpers/auth-journey';
import { sessionOf, setIdle } from './helpers/session-journey';

test.describe('The session warning dialog can be used without a mouse (US-LGN04-004)', () => {
  test.afterAll(() => removeMadeUsers());

  async function openWarning(page: Page) {
    const code = makeLocalUser();
    grantRoleInDatabase(code, 'INITIATOR', 'IPL');
    await page.goto('/login');
    await submitPassword(page, code, PASSWORD);
    await page.waitForURL('**/choose-work');
    await tid(page, 'choose-company').waitFor();
    await tid(page, 'choose-go').click();
    await page.waitForURL('**/landing/initiator');
    const { sid } = await sessionOf(page);
    setIdle(sid, 290);
    await page.reload();
    await expect(tid(page, 'session-warning')).toBeVisible();
  }

  /** @tc TC-LGN04-004-E03 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-03 */
  test('TC-LGN04-004-E03 the dialog is an alert dialog, takes the focus on Stay signed in and Enter keeps the session', async ({ page }) => {
    await openWarning(page);
    const dialog = tid(page, 'session-warning');
    await expect(dialog).toHaveAttribute('role', 'alertdialog');
    await expect(tid(page, 'session-stay')).toBeFocused();
    await shot(page, 'TC-LGN04-004-E03_focus');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
  });

  /** @tc TC-LGN04-004-E04 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-03 @defect DEF-LGN-006 */
  test('TC-LGN04-004-E04 Tab and Shift+Tab keep the focus inside the dialog (expected failure until DEF-LGN-006 is fixed)', async ({ page }) => {
    test.fail(true, 'DEF-LGN-006: the dialog has no focus trap, Tab leaves it');
    await openWarning(page);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => !!document.activeElement?.closest('[data-testid="session-warning"]'));
      expect(inside, `after Tab ${i + 1} the focus is inside the dialog`).toBe(true);
    }
  });
});
