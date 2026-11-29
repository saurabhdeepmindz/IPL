/**
 * @file           transaction-context.ts
 * @module         DatabaseModule
 *
 * @description
 * Transaction context. In plain words: remembers the transaction that is open for the code that is running, in the same way as the company context.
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
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/database/src/transaction-context.ts
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 * @lld-synced     v0.10
 * @status         built
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import type { Prisma } from './generated/client';

/** The client of an open transaction. */
export type TransactionClient = Prisma.TransactionClient;

const storage = new AsyncLocalStorage<TransactionClient>();

/**
 * TransactionContext.
 *
 * In plain words: `run` keeps a transaction for everything called inside it; `current` gives it back, or nothing.
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-013
 *   workflows: none (platform)
 *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.16
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 */
export class TransactionContext {
  /**
   * run.
   *
   * In plain words: runs `fn` with `tx` stored.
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
  static run<T>(tx: TransactionClient, fn: () => Promise<T>): Promise<T> {
    return storage.run(tx, fn);
  }

  /**
   * current.
   *
   * In plain words: the stored transaction, or undefined when none is open.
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
  static current(): TransactionClient | undefined {
    return storage.getStore();
  }
}
