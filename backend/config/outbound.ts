/**
 * @file    outbound.ts
 * @module  Config
 *
 * @description
 * Outbound targets. In plain words: the only systems the server may call, each with its base address and time-out, read from the environment (OUTBOUND_<NAME>_URL and OUTBOUND_<NAME>_TIMEOUT_MS); nothing else can be called, and a caller never passes an address.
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

/** One system the server may call. */
export interface OutboundTarget {
  baseUrl: string;
  timeoutMs: number;
}

/** The names of the targets the platform knows (SAP and the identity provider wait for IPL's details). */
export const OUTBOUND_NAMES = ['IDP', 'SAP', 'MAIL_API'] as const;

/**
 * loadOutboundTargets.
 *
 * In plain words: builds the target list from the environment; a name without an address is not a target.
 *
 * @epic      EPIC-SEC-01
 * @story     US-SEC01-008
 * @subtask   ST-SEC01-008-BE-01
 * @ac        AC-SEC-PLT-39
 * @status    built
 *
 * @param env The environment
 * @returns The targets that have an address
 */
export function loadOutboundTargets(env: Record<string, string | undefined> = process.env): Record<string, OutboundTarget> {
  const out: Record<string, OutboundTarget> = {};
  for (const name of OUTBOUND_NAMES) {
    const url = env[`OUTBOUND_${name}_URL`]?.trim();
    if (!url) continue;
    const timeout = Number(env[`OUTBOUND_${name}_TIMEOUT_MS`]);
    out[name] = { baseUrl: url.replace(/\/+$/, ''), timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 5000 };
  }
  return out;
}

/** The limits of outside calls (decision L-17: Deepmindz set the defaults, Saurabh changes them; all are settings). */
export interface OutboundLimits {
  retries: number;
  retryWaitMs: number;
  retryFactor: number;
  breakerFailures: number;
  breakerWindowSeconds: number;
  breakerOpenSeconds: number;
  maxCalls: number;
}

/** 3 retries with waits of 0.5, 1 and 2 seconds; the breaker opens after 5 failures in 30 seconds for 60 seconds; 10 calls at once per target. */
export const DEFAULT_OUTBOUND_LIMITS: OutboundLimits = { retries: 3, retryWaitMs: 500, retryFactor: 2, breakerFailures: 5, breakerWindowSeconds: 30, breakerOpenSeconds: 60, maxCalls: 10 };

/** The environment names of the limits (OUTBOUND_RETRIES and so on). */
const LIMIT_ENV: Record<keyof OutboundLimits, string> = {
  retries: 'OUTBOUND_RETRIES',
  retryWaitMs: 'OUTBOUND_RETRY_WAIT_MS',
  retryFactor: 'OUTBOUND_RETRY_FACTOR',
  breakerFailures: 'OUTBOUND_BREAKER_FAILURES',
  breakerWindowSeconds: 'OUTBOUND_BREAKER_WINDOW_SECONDS',
  breakerOpenSeconds: 'OUTBOUND_BREAKER_OPEN_SECONDS',
  maxCalls: 'OUTBOUND_MAX_CALLS',
};

/**
 * loadOutboundLimits.
 *
 * In plain words: the limits of outside calls from the environment; a value that is not a whole number of zero or more falls back to the default.
 *
 * @epic      EPIC-SEC-01
 * @story     US-SEC01-013
 * @subtask   ST-SEC01-013-BE-03
 * @ac        AC-US-SEC01-013-03
 * @status    built
 *
 * @param env The environment
 * @returns The limits
 */
export function loadOutboundLimits(env: Record<string, string | undefined> = process.env): OutboundLimits {
  const out = { ...DEFAULT_OUTBOUND_LIMITS };
  for (const key of Object.keys(LIMIT_ENV) as Array<keyof OutboundLimits>) {
    const raw = env[LIMIT_ENV[key]];
    const n = Number(raw);
    if (raw !== undefined && raw !== '' && Number.isInteger(n) && n >= 0) out[key] = n;
  }
  return out;
}
