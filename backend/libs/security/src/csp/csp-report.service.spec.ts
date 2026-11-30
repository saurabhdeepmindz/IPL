/**
 * @file    csp-report.service.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the page-policy note service (US-SEC01-018). In plain words: the service keeps only three fields, cuts the query part of the addresses, writes one log line that holds no cookie, token or query value, accepts both shapes that browsers send, and never throws.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-018
 * @subtask        ST-SEC01-018-BE-01
 * @lld            LLD-EPIC-SEC-01 v0.13 §6.23
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.13.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/security/src/csp/csp-report.service.spec.ts
 * @lld-synced     v0.13
 * @owasp          A05 AC-SEC-PLT-58  (SC-A05-01)
 * @status         built
 */

import { CspReportService } from './csp-report.service';

describe('CspReportService (US-SEC01-018)', () => {
  const lines: string[] = [];
  const service = new CspReportService((line: string) => lines.push(line));
  beforeEach(() => (lines.length = 0));

  /** @tc TC-SEC01-018-S01 @story US-SEC01-018 @ac AC-US-SEC01-018-01 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S01 the report-uri shape keeps three fields and writes one line', () => {
    const kept = service.keep({ 'csp-report': { 'blocked-uri': 'https://evil.example/x.js', 'document-uri': 'https://ams.example/login', 'violated-directive': 'script-src', 'original-policy': 'default-src self', 'source-file': 'x' } });
    expect(kept).toBe(true);
    expect(lines).toHaveLength(1);
    const body = JSON.parse(lines[0].replace(/^csp-report /, ''));
    expect(Object.keys(body).sort()).toEqual(['at', 'blockedUri', 'documentUri', 'violatedDirective']);
    expect(body.blockedUri).toBe('https://evil.example/x.js');
    expect(body.violatedDirective).toBe('script-src');
  });

  /** @tc TC-SEC01-018-S01 @story US-SEC01-018 @ac AC-US-SEC01-018-01 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S01 the report-to shape (a list) is read too', () => {
    const kept = service.keep([{ type: 'csp-violation', body: { blockedURL: 'inline', documentURL: 'https://ams.example/a', effectiveDirective: 'style-src-elem' } }]);
    expect(kept).toBe(true);
    const body = JSON.parse(lines[0].replace(/^csp-report /, ''));
    expect(body).toMatchObject({ blockedUri: 'inline', documentUri: 'https://ams.example/a', violatedDirective: 'style-src-elem' });
  });

  /** @tc TC-SEC01-018-S05 @story US-SEC01-018 @ac AC-US-SEC01-018-05 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S05 the query and the fragment of the addresses are cut off, and a line break cannot start a second line', () => {
    service.keep({ 'csp-report': { 'blocked-uri': 'https://evil.example/x.js?token=SECRET#frag', 'document-uri': 'https://ams.example/set-password?token=ABC123\nfake line', 'violated-directive': 'script-src' } });
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toMatch(/SECRET|ABC123|token=/);
    expect(lines[0]).not.toContain('\n');
  });

  /** @tc TC-SEC01-018-S05 @story US-SEC01-018 @ac AC-US-SEC01-018-05 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S05 other fields, cookies and tokens in the note are never written', () => {
    service.keep({ 'csp-report': { 'blocked-uri': 'a', 'document-uri': 'b', 'violated-directive': 'c', cookie: 'sid=1', authorization: 'Bearer x', 'script-sample': 'password=1' } });
    expect(lines[0]).not.toMatch(/sid=1|Bearer|password/);
  });

  /** @tc TC-SEC01-018-S02 @story US-SEC01-018 @ac AC-US-SEC01-018-02 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it.each([[null], [undefined], ['text'], [42], [{}], [[]], [{ 'csp-report': 'x' }], [{ 'csp-report': { unknown: 1 } }]])('S02 %p is not kept and nothing throws', (raw) => {
    expect(() => service.keep(raw)).not.toThrow();
    expect(service.keep(raw)).toBe(false);
    expect(lines).toHaveLength(0);
  });

  /** @tc TC-SEC01-018-S02 @story US-SEC01-018 @ac AC-US-SEC01-018-02 @owasp A05 AC-SEC-PLT-58 (SC-A05-01) */
  it('S02 a very long value is cut', () => {
    service.keep({ 'csp-report': { 'blocked-uri': 'x'.repeat(5000), 'document-uri': 'y', 'violated-directive': 'z' } });
    expect(lines[0].length).toBeLessThan(1000);
  });
});
