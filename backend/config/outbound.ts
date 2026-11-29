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
