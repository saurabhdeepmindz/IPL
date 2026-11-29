/**
 * @file          circuit-breaker.ts
 * @module        SecurityModule
 *
 * @description
 * Circuit breaker. In plain words: stops calling a system that keeps failing, for a short time, and caps calls at once.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-013
 * @subtask       ST-SEC01-013-BE-03
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.16
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/security/src/outbound/circuit-breaker.ts
 * @lld-synced    v0.10
 * @status        built
 */

import type { OutboundLimits } from '@config/outbound';

/** What the breaker remembers about one target. */
interface TargetState {
  failures: number[];
  openedAt: number | null;
  trial: boolean;
  inProgress: number;
}

/**
 * CircuitBreaker.
 *
 * In plain words: counts failures per target, opens after the stated number inside the stated time, lets one trial call through when the open time has passed, and caps the calls at once.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-013
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.16
 * @owasp A10 AC-SEC-PLT-57  (SC-A10-03)
 */
export class CircuitBreaker {
  private readonly states = new Map<string, TargetState>();

  constructor(
    private readonly limits: OutboundLimits,
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * allow.
   *
   * In plain words: answers whether a call to the target may start now, and counts it as in progress when it may.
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
   * @returns boolean
   */
  allow(target: string): boolean {
    const s = this.state(target);
    if (s.openedAt !== null) {
      if (this.now() - s.openedAt < this.limits.breakerOpenSeconds * 1000 || s.trial) return false;
      s.trial = true;
    } else if (s.inProgress >= this.limits.maxCalls) return false;
    s.inProgress += 1;
    return true;
  }

  /**
   * record.
   *
   * In plain words: notes how a call ended: a success closes the breaker; a failure is counted and may open it.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-013
   * @subtask   ST-SEC01-013-BE-03
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.16
   * @ac        AC-US-SEC01-013-03
   * @owasp A10 AC-SEC-PLT-57  (SC-A10-03)
   * @status    built
   */
  record(target: string, ok: boolean): void {
    const s = this.state(target);
    s.inProgress = Math.max(0, s.inProgress - 1);
    if (ok) {
      s.failures = [];
      s.openedAt = null;
      s.trial = false;
      return;
    }
    const t = this.now();
    s.failures = s.failures.filter((f) => t - f < this.limits.breakerWindowSeconds * 1000);
    s.failures.push(t);
    s.trial = false;
    if (s.failures.length >= this.limits.breakerFailures) s.openedAt = t;
  }

  private state(target: string): TargetState {
    let s = this.states.get(target);
    if (!s) {
      s = { failures: [], openedAt: null, trial: false, inProgress: 0 };
      this.states.set(target, s);
    }
    return s;
  }
}
