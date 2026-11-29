/**
 * @file    contract.ts
 * @module  Organisation
 *
 * @description
 * User workspace contract. In plain words: the interface for the workspace (role) a user used last in a company.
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

/**
 * UserWorkspaceRepository.
 *
 * In plain words: remembers the last workspace of a user in a company.
 *
 * @rtm
 *   epics:     EPIC-LGN-05
 *   stories:   US-LGN05-001
 *   workflows: UF-03
 *   contracts: API-ME-03
 *   ac:        AC-US-LGN05-001-05
 *   lld:       LLD-EPIC-LGN-05 v0.1 section 8
 */
export abstract class UserWorkspaceRepository {
  /** Returns the role code last used by the user in the company, or null. */
  abstract findLast(userId: string, companyCode: string): Promise<string | null>;

  /** Stores the role code as the last workspace (one row for each user and company). */
  abstract save(userId: string, companyCode: string, roleCode: string): Promise<void>;
}
