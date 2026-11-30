/**
 * @file    csp-header.test.ts
 * @module  Tests
 *
 * @description
 * Header switch of the page policy (US-SEC01-018). In plain words: the page carries the policy as report-only by default, as an enforced policy when CSP_ENFORCE is true, and both carry the report address; the other header values do not change.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-018
 * @subtask        ST-SEC01-018-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.13 §6.23
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.13.md
 * @lld-synced     v0.13
 * @owasp          A05 AC-SEC-PLT-58  (SC-A05-01)
 * @status         built
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

async function headersWith(env: Record<string, string | undefined>): Promise<Record<string, string>> {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const mod = await import('../../../next.config');
  const rules = await (mod.default.headers as () => Promise<{ headers: { key: string; value: string }[] }[]>)();
  return Object.fromEntries(rules[0].headers.map((h) => [h.key, h.value]));
}

describe('page policy switch (US-SEC01-018)', () => {
  afterEach(() => {
    delete process.env.CSP_ENFORCE;
  });

  /** @tc TC-SEC01-018-S04 @story US-SEC01-018 @ac AC-US-SEC01-018-04 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S04 the default is report-only and names the report address', async () => {
    const h = await headersWith({ CSP_ENFORCE: undefined, NEXT_PUBLIC_API_BASE_URL: 'https://api.example/api/v1' });
    expect(h['Content-Security-Policy-Report-Only']).toContain('report-uri https://api.example/api/v1/csp-report');
    expect(h['Content-Security-Policy']).toBeUndefined();
  });

  /** @tc TC-SEC01-018-S04 @story US-SEC01-018 @ac AC-US-SEC01-018-04 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S04 CSP_ENFORCE=true switches to the enforced header and drops report-only', async () => {
    const h = await headersWith({ CSP_ENFORCE: 'true', NEXT_PUBLIC_API_BASE_URL: 'https://api.example/api/v1' });
    expect(h['Content-Security-Policy']).toContain("default-src 'self'");
    expect(h['Content-Security-Policy']).toContain('report-uri https://api.example/api/v1/csp-report');
    expect(h['Content-Security-Policy-Report-Only']).toBeUndefined();
  });

  /** @tc TC-SEC01-018-S04 @story US-SEC01-018 @ac AC-US-SEC01-018-04 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S04 any other value keeps report-only (only the word true enforces)', async () => {
    const h = await headersWith({ CSP_ENFORCE: '1', NEXT_PUBLIC_API_BASE_URL: 'https://api.example/api/v1' });
    expect(h['Content-Security-Policy-Report-Only']).toBeDefined();
    expect(h['Content-Security-Policy']).toBeUndefined();
  });

  /** @tc TC-SEC01-018-S04 @story US-SEC01-018 @ac AC-US-SEC01-018-04 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S04 the other security headers stay', async () => {
    const h = await headersWith({ CSP_ENFORCE: undefined });
    for (const k of ['Strict-Transport-Security', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) expect(h[k]).toBeDefined();
  });
});
