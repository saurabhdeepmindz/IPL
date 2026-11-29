/**
 * @file    page-headers.spec.ts
 * @module  Tests
 *
 * @description
 * Playwright security test of the page header set (AC-SEC-PLT-20, decision L-12). In plain words: a sample of page routes (the sign-in page, the signed-out page, the session-ended page and a protected page that redirects) carries the header set, and the content policy is present in report-only mode.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-003
 * @subtask        ST-SEC01-003-FE-03
 * @lld            LLD-EPIC-SEC-01 v0.3 §6.3
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @lld-synced     v0.3
 * @status         built
 */

import { expect, test } from '@playwright/test';

const PAGES = ['/login', '/signed-out', '/session-ended', '/forgot-password', '/dashboard'];

test.describe('Pages carry the security header set (US-SEC01-003)', () => {
  /** @tc TC-SEC01-003-S02 @story US-SEC01-003 @ac AC-SEC-PLT-20 @subtask ST-SEC01-003-FE-03 In plain words: every sampled page answers with the header set; the content policy is in report-only mode with frame-ancestors none and the UX4G host allowed. */
  test('TC-SEC01-003-S02 a sample of page routes carries the header set and the report-only content policy', async ({ request }) => {
    for (const path of PAGES) {
      const res = await request.get(path, { maxRedirects: 0 });
      const h = res.headers();
      expect(h['x-content-type-options'], path).toBe('nosniff');
      expect(h['x-frame-options'], path).toBe('DENY');
      expect(h['x-powered-by'], path).toBeUndefined();
      expect(h['cross-origin-opener-policy'], path).toBe('same-origin');
      expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
      expect(h['strict-transport-security'], path).toContain('max-age=');
      expect(h['permissions-policy'], path).toContain('camera=()');
      const policy = h['content-security-policy-report-only'] ?? '';
      expect(policy, path).toContain("frame-ancestors 'none'");
      expect(policy, path).toContain('https://cdn.ux4g.gov.in');
      expect(policy, path).toContain("object-src 'none'");
      expect(h['content-security-policy'], `${path} is report-only for now`).toBeUndefined();
    }
  });
});
