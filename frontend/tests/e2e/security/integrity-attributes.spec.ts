/**
 * @file          integrity-attributes.spec.ts
 * @module        Security tests, browser
 *
 * @description
 * Integrity attribute test. In plain words: every outside script and style on a page names its hash.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-016
 * @subtask       ST-SEC01-016-FE-01, ST-SEC01-016-FE-03
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.19
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/e2e/security/integrity-attributes.spec.ts
 * @lld-synced    v0.10
 * @status        built
 */

import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const PAGES = ['/login', '/forgot-password', '/signed-out'];
const CHECK = path.resolve(__dirname, '../../../scripts/check-outside-files.mjs');
const SRC = path.resolve(__dirname, '../../../src');

/**
 * IntegrityAttributeTests.
 *
 * In plain words: SC-A08-05: outside scripts and styles are loaded with their hash.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-016
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.19
 * @owasp A08 AC-SEC-PLT-53  (SC-A08-05)
 */
test.describe('IntegrityAttributeTests (US-SEC01-016)', () => {
  /**
   * outside_files_have_hashes.
   *
   * In plain words: every script and style from another origin has an integrity hash and the cross-origin attribute.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-016
   * @subtask   ST-SEC01-016-FE-01
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.19
   * @ac        AC-US-SEC01-016-01
   * @owasp A08 AC-SEC-PLT-53  (SC-A08-05)
   * @tc        TC-SEC01-016-S01
   * @status    built
   */
  test('TC-SEC01-016-S01 outside_files_have_hashes', async ({ page, baseURL }) => {
    const own = new URL(baseURL ?? 'http://localhost:3001').origin;
    let outside = 0;
    for (const route of PAGES) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const tags = await page.$$eval('script[src], link[rel="stylesheet"][href]', (els) =>
        els.map((e) => ({ url: (e as HTMLScriptElement).src || (e as HTMLLinkElement).href, integrity: e.getAttribute('integrity'), crossorigin: e.getAttribute('crossorigin') })),
      );
      for (const tag of tags.filter((t) => new URL(t.url).origin !== own)) {
        outside += 1;
        expect(tag.integrity, `${route}: ${tag.url}`).toMatch(/^sha384-/);
        expect(tag.crossorigin, `${route}: ${tag.url}`).not.toBeNull();
      }
    }
    expect(outside, 'the sample must contain at least one outside file, or the test proves nothing').toBeGreaterThan(0);
  });

  /**
   * check_script_flags_a_missing_hash.
   *
   * In plain words: the lint check passes on the real files and fails on a copy where one hash is taken out.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-016
   * @subtask   ST-SEC01-016-FE-02
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.19
   * @ac        AC-US-SEC01-016-01
   * @owasp A08 AC-SEC-PLT-53  (SC-A08-05)
   * @tc        TC-SEC01-016-S01
   * @status    built
   */
  test('TC-SEC01-016-S01 check_script_flags_a_missing_hash', async () => {
    const run = (root: string): number => {
      try {
        execFileSync(process.execPath, [CHECK, root], { stdio: 'pipe' });
        return 0;
      } catch (err) {
        return (err as { status: number }).status;
      }
    };
    expect(run(path.resolve(SRC, '..')), 'the real files must pass').toBe(0);
    const copy = mkdtempSync(path.join(tmpdir(), 'outside-'));
    cpSync(SRC, path.join(copy, 'src'), { recursive: true });
    const layout = path.join(copy, 'src/app/layout.tsx');
    writeFileSync(layout, readFileSync(layout, 'utf8').replace(/integrity=\{UX4G_INTEGRITY\.css\}\s*/, ''));
    expect(run(copy), 'a tag without its hash must fail').toBe(1);
  });
});
