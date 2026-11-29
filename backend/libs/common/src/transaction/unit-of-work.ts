/**
 * @file           unit-of-work.ts
 * @module         CommonModule
 *
 * @description
 * Unit of work (port). In plain words: runs a whole action, data changes and audit entry, as one unit that succeeds or fails together.
 *
 * @author         Deepmindz AMS team
 * @version        0.1.0
 * @since          2026-11-29
 *
 * @defect         DEF-SEC-004
 * @story          US-SEC01-013
 * @subtask        ST-SEC01-013-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.16
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/common/src/transaction/unit-of-work.ts
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 * @lld-synced     v0.10
 * @status         built
 */

/**
 * UnitOfWork.
 *
 * In plain words: services call `run` around everything an action writes; the implementation decides how the writes become one transaction.
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-013
 *   workflows: none (platform)
 *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.16
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 */
export abstract class UnitOfWork {
  /**
   * run.
   *
   * In plain words: runs `fn` as one unit. Called inside a unit it just runs `fn` in it; otherwise it opens the unit, runs `fn` and commits, and on any error rolls everything back and throws the error again.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-013
   * @subtask   ST-SEC01-013-BE-02
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.16
   * @ac        AC-US-SEC01-013-02
   * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
   * @status    built
   */
  abstract run<T>(fn: () => Promise<T>): Promise<T>;
}
