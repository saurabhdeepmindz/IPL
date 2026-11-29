/**
 * @file           prisma-unit-of-work.ts
 * @module         DatabaseModule
 *
 * @description
 * Prisma unit of work. In plain words: opens one database transaction for an action and lets the repositories and the audit repository join it.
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
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/database/src/prisma-unit-of-work.ts
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 * @lld-synced     v0.10
 * @status         built
 */

import { Injectable } from '@nestjs/common';
import { UnitOfWork } from '@libs/common';
import { PrismaService } from './prisma.service';

/**
 * PrismaUnitOfWork.
 *
 * In plain words: implements `UnitOfWork` with one database transaction; inside an open transaction it joins instead of opening a second one.
 *
 * @rtm
 *   epics:     EPIC-SEC-01
 *   stories:   US-SEC01-013
 *   workflows: none (platform)
 *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.16
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 */
@Injectable()
export class PrismaUnitOfWork extends UnitOfWork {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /**
   * run.
   *
   * In plain words: joins the open transaction, or opens one and keeps it for everything called inside; an error rolls everything back.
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
  async run<T>(fn: () => Promise<T>): Promise<T> {
    return this.prisma.transaction(() => fn());
  }
}
