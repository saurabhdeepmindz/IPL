/**
 * @file    it-adm-ses.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright integration journey IT-ADM-SES (US-LGN04-007). In plain words: the Administrator deactivates a user who is signed in in the browser; the user is sent to the session-ended page on the next call and cannot sign in again.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-007
 * @subtask        ST-LGN04-007-IN-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.2
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @lld-synced     v0.2
 * @status         built
 */

import { expect, test, type APIRequestContext } from '@playwright/test';
import { PASSWORD, grantRoleInDatabase, makeLocalUser, removeMadeUsers, submitPassword, tid } from '../helpers/auth-journey';

const API = process.env.E2E_API_URL ?? 'http://localhost:3100/api/v1';
const admin = async (request: APIRequestContext) => ({ Authorization: `Bearer ${(await (await request.post(`${API}/dev/sign-in`, { data: { employeeCode: '10001', companyCode: 'IPL' } })).json()).data.accessToken as string}` });

test.describe('QA engineer verifies the Administrator module and the session end together (US-LGN04-007)', () => {
  test.afterAll(() => removeMadeUsers());

  /** @tc TC-LGN04-007-E01 @tc TC-LGN04-005-E02 @story US-LGN04-007 @ac AC-US-LGN04-007-01 @subtask ST-LGN04-007-IN-02 */
  test('TC-LGN04-007-E01 a user the Administrator deactivates is sent to the session-ended page and cannot sign in again', async ({ page, request }) => {
    const code = makeLocalUser();
    grantRoleInDatabase(code, 'INITIATOR', 'IPL');
    await page.goto('/login');
    await submitPassword(page, code, PASSWORD);
    await page.waitForURL('**/choose-work');
    await tid(page, 'choose-company').waitFor();
    await tid(page, 'choose-go').click();
    await page.waitForURL('**/landing/initiator');
    const done = await request.post(`${API}/users/${code}/deactivate`, { headers: await admin(request), data: { reason: 'OTHER', note: 'IT-ADM-SES journey' } });
    expect(done.status()).toBe(200);
    await page.reload();
    await expect(tid(page, 'session-ended')).toBeVisible({ timeout: 20_000 });
    await page.goto('/login');
    await submitPassword(page, code, PASSWORD);
    await expect(page.getByText(/not active|inactive|deactivated/i).first()).toBeVisible();
  });
});
