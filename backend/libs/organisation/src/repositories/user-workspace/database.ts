/**
 * @file    database.ts
 * @module  Organisation
 *
 * @description
 * User workspace, Prisma side. In plain words: the Prisma implementation of the last-workspace contract.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-001
 * @subtask        ST-LGN05-001-BE-02
 * @lld            LLD-EPIC-LGN-05 v0.1 §8
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @status         built
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '@libs/database';
import { UserWorkspaceRepository } from './contract';

/**
 * UserWorkspaceDatabaseRepository.
 *
 * In plain words: the Prisma implementation of the last workspace.
 *
 * @rtm
 *   epics:     EPIC-LGN-05
 *   stories:   US-LGN05-001
 *   workflows: UF-03
 *   contracts: API-ME-03
 *   ac:        AC-US-LGN05-001-05
 *   lld:       LLD-EPIC-LGN-05 v0.1 section 8
 */
@Injectable()
export class UserWorkspaceDatabaseRepository extends UserWorkspaceRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findLast(userId: string, companyCode: string): Promise<string | null> {
    const row = await this.prisma.db.userWorkspace.findUnique({ where: { userId_companyCode: { userId, companyCode } }, select: { roleCode: true } });
    return row?.roleCode ?? null;
  }

  async save(userId: string, companyCode: string, roleCode: string): Promise<void> {
    await this.prisma.db.userWorkspace.upsert({
      where: { userId_companyCode: { userId, companyCode } },
      create: { userId, companyCode, roleCode },
      update: { roleCode },
    });
  }
}
