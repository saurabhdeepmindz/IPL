/**
 * @file          retry-policy.ts
 * @module        SecurityModule
 *
 * @description
 * Retry policy. In plain words: how long to wait between tries of an outside call and when to stop.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-013
 * @subtask       ST-SEC01-013-BE-03
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.16
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/security/src/outbound/retry-policy.ts
 * @lld-synced    v0.10
 * @status        built
 */

import type { OutboundLimits } from '@config/outbound';

/**
 * RetryPolicy.
 *
 * In plain words: gives the wait before each retry of an outside call (longer each time, with a small spread) and says when to stop.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-013
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.16
 * @owasp A10 AC-SEC-PLT-57  (SC-A10-03)
 */
export class RetryPolicy {
  constructor(
    private readonly limits: OutboundLimits,
    private readonly random: () => number = Math.random,
  ) {}

  /**
   * nextDelay.
   *
   * In plain words: the wait in milliseconds before the retry that follows failure number `attempt` (1 for the first failure), or null when the stated number of retries is used up.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-013
   * @subtask   ST-SEC01-013-BE-03
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.16
   * @ac        AC-US-SEC01-013-03
   * @owasp A10 AC-SEC-PLT-57  (SC-A10-03)
   * @status    built
   *
   * @returns number | null
   */
  nextDelay(attempt: number): number | null {
    if (attempt < 1 || attempt > this.limits.retries) return null;
    const base = this.limits.retryWaitMs * this.limits.retryFactor ** (attempt - 1);
    return Math.round(base + base * 0.1 * this.random());
  }
}
