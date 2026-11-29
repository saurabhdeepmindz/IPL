/**
 * @file           retry-breaker.spec.ts
 * @module         SecurityModule
 *
 * @description
 * Unit tests of the retry policy, the circuit breaker and the outside-call client with both (Jest). Written before the code. In plain words: waits grow and stop, the breaker opens and closes, calls at once are capped.
 *
 * @author         Deepmindz AMS team
 * @version        0.1.0
 * @since          2026-11-29
 *
 * @story          US-SEC01-013
 * @subtask        ST-SEC01-013-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.16
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/security/src/outbound/retry-breaker.spec.ts
 * @lld-synced     v0.10
 * @status         built
 */

import { DEFAULT_OUTBOUND_LIMITS, loadOutboundLimits } from '@config/outbound';
import { CircuitBreaker } from './circuit-breaker';
import { OutboundCallClient } from './outbound-call.client';
import { RetryPolicy } from './retry-policy';

const limits = { ...DEFAULT_OUTBOUND_LIMITS };
const targets = { SAP: { baseUrl: 'https://sap.internal.example', timeoutMs: 50 } };

/**
 * @owasp A10 AC-SEC-PLT-57  (SC-A10-03)
 * Supporting unit tests of TC-SEC01-013-S03.
 */
describe('limits of outside calls (L-17)', () => {
  it('the defaults are 3 retries with waits of 0.5, 1 and 2 seconds, a breaker of 5 failures in 30 seconds for 60 seconds, and 10 calls at once', () => {
    expect(DEFAULT_OUTBOUND_LIMITS).toEqual({ retries: 3, retryWaitMs: 500, retryFactor: 2, breakerFailures: 5, breakerWindowSeconds: 30, breakerOpenSeconds: 60, maxCalls: 10 });
    expect(loadOutboundLimits({ OUTBOUND_RETRIES: '1', OUTBOUND_MAX_CALLS: '4' })).toMatchObject({ retries: 1, maxCalls: 4, retryWaitMs: 500 });
    expect(loadOutboundLimits({ OUTBOUND_RETRIES: 'x', OUTBOUND_MAX_CALLS: '-1' })).toEqual(DEFAULT_OUTBOUND_LIMITS);
  });
});

describe('RetryPolicy', () => {
  it('waits grow by the factor and stop after the stated number', () => {
    const policy = new RetryPolicy(limits, () => 0);
    expect([1, 2, 3].map((n) => policy.nextDelay(n))).toEqual([500, 1000, 2000]);
    expect(policy.nextDelay(4)).toBeNull();
  });

  it('adds a small spread of at most a tenth', () => {
    const policy = new RetryPolicy(limits, () => 1);
    expect(policy.nextDelay(1)).toBe(550);
  });
});

describe('CircuitBreaker', () => {
  it('opens after the stated failures inside the window, refuses for the open time, then lets one trial call through', () => {
    let now = 0;
    const breaker = new CircuitBreaker(limits, () => now);
    for (let i = 0; i < 5; i += 1) {
      expect(breaker.allow('SAP')).toBe(true);
      breaker.record('SAP', false);
      now += 1000;
    }
    expect(breaker.allow('SAP')).toBe(false);
    now += 58_000;
    expect(breaker.allow('SAP')).toBe(false);
    now += 2000;
    expect(breaker.allow('SAP')).toBe(true);
    expect(breaker.allow('SAP')).toBe(false);
    breaker.record('SAP', true);
    expect(breaker.allow('SAP')).toBe(true);
  });

  it('forgets failures that are older than the window', () => {
    let now = 0;
    const breaker = new CircuitBreaker(limits, () => now);
    for (let i = 0; i < 4; i += 1) {
      breaker.allow('SAP');
      breaker.record('SAP', false);
      now += 10_000;
    }
    expect(breaker.allow('SAP')).toBe(true);
  });

  it('refuses a call above the number allowed at once, and counts the call again when it ends', () => {
    const breaker = new CircuitBreaker({ ...limits, maxCalls: 2 }, () => 0);
    expect([breaker.allow('SAP'), breaker.allow('SAP'), breaker.allow('SAP')]).toEqual([true, true, false]);
    breaker.record('SAP', true);
    expect(breaker.allow('SAP')).toBe(true);
    expect(breaker.allow('OTHER')).toBe(true);
  });
});

describe('OutboundCallClient with the retry policy and the breaker', () => {
  const failing = async () => ({ ok: false, status: 503, json: async () => ({}) });

  it('retries a failing GET with growing waits, then answers with the standard error', async () => {
    const waits: number[] = [];
    let calls = 0;
    const client = new OutboundCallClient(targets, async () => { calls += 1; return failing(); }, { limits, sleep: async (ms) => { waits.push(ms); }, random: () => 0, now: () => 0 });
    await expect(client.send('SAP', { path: '/vendors' })).rejects.toMatchObject({ status: 502, code: 'UPSTREAM_FAILED' });
    expect(calls).toBe(4);
    expect(waits).toEqual([500, 1000, 2000]);
  });

  it('does not retry a POST unless the caller says so, and never retries a 4xx answer', async () => {
    let calls = 0;
    const client = new OutboundCallClient(targets, async () => { calls += 1; return failing(); }, { limits, sleep: async () => undefined, random: () => 0, now: () => 0 });
    await expect(client.send('SAP', { method: 'POST', path: '/orders', body: {} })).rejects.toMatchObject({ code: 'UPSTREAM_FAILED' });
    expect(calls).toBe(1);
    calls = 0;
    const notFound = new OutboundCallClient(targets, async () => { calls += 1; return { ok: false, status: 404, json: async () => ({}) }; }, { limits, sleep: async () => undefined, random: () => 0, now: () => 0 });
    await expect(notFound.send('SAP', { path: '/vendors' })).rejects.toMatchObject({ code: 'UPSTREAM_FAILED' });
    expect(calls).toBe(1);
  });

  it('stops calling a target that keeps failing: the breaker answers without a call and without detail', async () => {
    let calls = 0;
    const client = new OutboundCallClient(targets, async () => { calls += 1; return failing(); }, { limits: { ...limits, retries: 0 }, sleep: async () => undefined, random: () => 0, now: () => 0 });
    for (let i = 0; i < 5; i += 1) await client.send('SAP', { path: '/vendors' }).catch(() => undefined);
    expect(calls).toBe(5);
    const paused = (await client.send('SAP', { path: '/vendors' }).catch((x: unknown) => x)) as { status: number; code: string; getResponse: () => unknown };
    expect(calls).toBe(5);
    expect(paused).toMatchObject({ status: 503, code: 'UPSTREAM_PAUSED' });
    expect(JSON.stringify(paused.getResponse())).not.toMatch(/sap\.internal|503 |breaker/i);
  });

  it('a call that succeeds after a failure ends without further waits', async () => {
    const answers = [failing, async () => ({ ok: true, status: 200, json: async () => ({ ok: 1 }) })];
    const waits: number[] = [];
    const client = new OutboundCallClient(targets, async () => (answers.shift() as typeof failing)(), { limits, sleep: async (ms) => { waits.push(ms); }, random: () => 0, now: () => 0 });
    expect(await client.send('SAP', { path: '/vendors' })).toEqual({ ok: 1 });
    expect(waits).toEqual([500]);
  });
});
