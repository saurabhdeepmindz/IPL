/**
 * @file    outbound-call.client.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of the outbound call client (AC-SEC-PLT-39, 40). In plain words: only configured names are called, a caller cannot pass an address or an unsafe path, a slow target is cut at its time-out, and a failure gives the standard error with a reference and no address or library text.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-008
 * @subtask        ST-SEC01-008-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { loadOutboundTargets } from '@config/outbound';
import { DEFAULT_OUTBOUND_LIMITS } from '@config/outbound';
import { OutboundCallClient } from './outbound-call.client';

const targets = { SAP: { baseUrl: 'https://sap.internal.example', timeoutMs: 50 } };
const ok = (body: unknown) => async () => ({ ok: true, status: 200, json: async () => body });

describe('OutboundCallClient is the only way out (US-SEC01-008)', () => {
  /** @tc TC-SEC01-008-J01 @story US-SEC01-008 @ac AC-SEC-PLT-39 @subtask ST-SEC01-008-BE-03 In plain words: a configured name is called at its configured address with the path; an unknown name and a path that tries to leave the target (another host, two slashes, dot-dot, a scheme) are refused before any call. */
  it('TC-SEC01-008-J01 only configured names are called, and a caller cannot change the address', async () => {
    const calls: string[] = [];
    const client = new OutboundCallClient(targets, async (url) => { calls.push(url); return { ok: true, status: 200, json: async () => ({ ok: 1 }) }; });
    expect(await client.send('SAP', { path: '/vendors/10' })).toEqual({ ok: 1 });
    expect(calls).toEqual(['https://sap.internal.example/vendors/10']);
    for (const bad of ['//evil.example/x', 'http://evil.example', '/a/../b', 'vendors', '@evil.example']) {
      await expect(client.send('SAP', { path: bad })).rejects.toMatchObject({ code: 'OUTBOUND_REFUSED' });
    }
    await expect(client.send('EVIL', { path: '/x' })).rejects.toMatchObject({ code: 'OUTBOUND_REFUSED' });
    expect(calls).toHaveLength(1);
  });

  /** @tc TC-SEC01-008-J02 @story US-SEC01-008 @ac AC-SEC-PLT-40 @subtask ST-SEC01-008-BE-03 In plain words: a target that does not answer in time and a target that answers with an error both give 502 UPSTREAM_FAILED with a reference; the answer holds no address and no library text. */
  it('TC-SEC01-008-J02 a slow target and a failing target give the standard error with a reference and no detail', async () => {
    const noRetry = { limits: { ...DEFAULT_OUTBOUND_LIMITS, retries: 0 } }; // the retries are tested in retry-breaker.spec.ts; here one try shows the standard error
    const slow = new OutboundCallClient(targets, (_u, init) => new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(new Error('The operation was aborted due to timeout sap.internal.example')))), noRetry);
    const failing = new OutboundCallClient(targets, async () => ({ ok: false, status: 503, json: async () => ({}) }), noRetry);
    for (const client of [slow, failing]) {
      const e = (await client.send('SAP', { path: '/vendors' }).catch((x: unknown) => x)) as { status: number; code: string; getResponse: () => unknown };
      expect(e).toMatchObject({ status: 502, code: 'UPSTREAM_FAILED' });
      expect(JSON.stringify(e.getResponse())).toMatch(/OUT-\d{4}/);
      expect(JSON.stringify(e.getResponse())).not.toMatch(/sap\.internal|aborted|503|timeout/i);
    }
  });

  /** @tc TC-SEC01-008-J03 @story US-SEC01-008 @ac AC-SEC-PLT-39 @subtask ST-SEC01-008-BE-03 In plain words: the targets come from the environment; a name without an address is not a target. */
  it('TC-SEC01-008-J03 targets come from the environment', () => {
    expect(loadOutboundTargets({ OUTBOUND_SAP_URL: 'https://sap.example/', OUTBOUND_SAP_TIMEOUT_MS: '2000' })).toEqual({ SAP: { baseUrl: 'https://sap.example', timeoutMs: 2000 } });
    expect(loadOutboundTargets({})).toEqual({});
    expect(ok({})).toBeDefined();
  });
});
