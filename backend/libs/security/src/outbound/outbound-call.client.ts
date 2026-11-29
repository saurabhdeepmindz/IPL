/**
 * @file    outbound-call.client.ts
 * @module  SecurityModule
 *
 * @description
 * Outbound call client. In plain words: the only way the server calls another system. The target is a configured name, the address comes from configuration, the call has a time-out, and a failure gives a standard error with a reference and nothing about the address or the library (SSRF and leak control).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-008
 * @subtask        ST-SEC01-008-BE-01
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { randomInt } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { AppException } from '@libs/common';
import { DEFAULT_OUTBOUND_LIMITS, type OutboundLimits, type OutboundTarget } from '@config/outbound';
import { CircuitBreaker } from './circuit-breaker';
import { RetryPolicy } from './retry-policy';

/** What a caller may say about a call: the name of the target and the path on it. */
export interface OutboundRequest {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** A POST or PUT is retried only when the caller says it is safe to repeat; a GET is always retried. */
  retry?: boolean;
}

/** The part of fetch that the client uses (a test passes a stand-in). */
export type FetchFn = (url: string, init: { method: string; headers: Record<string, string>; body?: string; signal: AbortSignal }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** What a test or a module may change: the limits, the wait, the random spread and the clock. */
export interface OutboundOptions {
  limits?: OutboundLimits;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
}

/** A 4xx answer of the target: the request is wrong, so it is not repeated. */
class ClientError extends Error {}

/** A path on the target: starts with one slash, no scheme, no host, no dot-dot. */
const SAFE_PATH = /^\/(?!\/)[A-Za-z0-9._~!$&'()*+,;=:@%/?-]*$/;

/**
 * OutboundCallClient.
 *
 * In plain words: the only way out of the server
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-008
 *   ac:        AC-SEC-PLT-39, AC-SEC-PLT-40
 *   lld:       LLD-EPIC-SEC-01 v0.3 section 6
 */
@Injectable()
export class OutboundCallClient {
  private readonly logger = new Logger(OutboundCallClient.name);
  private readonly policy: RetryPolicy;
  private readonly breaker: CircuitBreaker;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(
    private readonly targets: Record<string, OutboundTarget>,
    private readonly fetchFn: FetchFn = fetch as unknown as FetchFn,
    options: OutboundOptions = {},
  ) {
    const limits = options.limits ?? DEFAULT_OUTBOUND_LIMITS;
    this.policy = new RetryPolicy(limits, options.random);
    this.breaker = new CircuitBreaker(limits, options.now);
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  }

  /**
   * send.
   *
   * In plain words: finds the target by name, builds the address from configuration and the path, calls with the time-out of the target and returns the JSON answer; a refused name or path, a time-out or a failure ends in a standard error.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-008
   * @subtask   ST-SEC01-008-BE-01
   * @ac        AC-SEC-PLT-39, AC-SEC-PLT-40
   * @status    built
   *
   * @param name The name of the target (for example SAP)
   * @param request The method, the path on the target and the body
   * @returns The answer body
   * @throws AppException 500 OUTBOUND_REFUSED for an unknown target or an unsafe path; 502 UPSTREAM_FAILED with a reference for any failure
   */
  async send(name: string, request: OutboundRequest): Promise<unknown> {
    const target = this.targets[name];
    if (!target) throw new AppException(500, 'OUTBOUND_REFUSED', 'This call is not allowed.');
    if (!SAFE_PATH.test(request.path) || request.path.includes('..')) throw new AppException(500, 'OUTBOUND_REFUSED', 'This call is not allowed.');
    const method = request.method ?? 'GET';
    const repeatable = method === 'GET' || request.retry === true;
    for (let attempt = 1; ; attempt += 1) {
      if (!this.breaker.allow(name)) throw new AppException(503, 'UPSTREAM_PAUSED', 'The other system is not being called for a moment. Please try again later.');
      try {
        const answer = await this.call(name, target, method, request);
        this.breaker.record(name, true);
        return answer;
      } catch (error) {
        this.breaker.record(name, false);
        const delay = repeatable && !(error instanceof ClientError) ? this.policy.nextDelay(attempt) : null;
        if (delay === null) throw this.failed(name, method, error);
        await this.sleep(delay);
      }
    }
  }

  /** One try: the answer as JSON, or an error (a 4xx answer is a ClientError and is not retried). */
  private async call(name: string, target: OutboundTarget, method: string, request: OutboundRequest): Promise<unknown> {
    const res = await this.fetchFn(`${target.baseUrl}${request.path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(request.headers ?? {}) },
      ...(request.body !== undefined ? { body: JSON.stringify(request.body) } : {}),
      signal: AbortSignal.timeout(target.timeoutMs),
    });
    if (res.ok) return res.json();
    const message = `target ${name} answered ${res.status}`;
    throw res.status >= 400 && res.status < 500 ? new ClientError(message) : new Error(message);
  }

  /** The standard error: the detail stays in the log with a reference; the caller gets neither the address nor the library's words. */
  private failed(name: string, method: string, error: unknown): AppException {
    const reference = `OUT-${String(randomInt(0, 10000)).padStart(4, '0')}`;
    this.logger.error(`${reference} ${name} ${method} failed: ${error instanceof Error ? error.message : String(error)}`);
    return new AppException(502, 'UPSTREAM_FAILED', 'The other system did not answer. Please try again later.', [], { reference });
  }
}
