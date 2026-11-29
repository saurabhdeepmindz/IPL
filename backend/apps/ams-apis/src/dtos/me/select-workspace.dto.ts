/**
 * @file    select-workspace.dto.ts
 * @module  AmsApis
 *
 * @description
 * Body of the workspace switch. In plain words: the code of the role the user wants to work as (API-ME-03).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-001
 * @subtask        ST-LGN05-001-BE-02
 * @contract       API-ME-03
 * @lld            LLD-EPIC-LGN-05 v0.1 §3
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @status         built
 */

import { IsString, Length } from 'class-validator';

/**
 * SelectWorkspaceDto.
 *
 * In plain words: body of API-ME-03: the role code the user chooses as workspace, for example PROCESSOR.
 *
 * @rtm
 *   epics:     EPIC-LGN-05
 *   stories:   US-LGN05-001
 *   workflows: UF-03
 *   contracts: API-ME-03
 *   ac:        AC-US-LGN05-001-01
 *   lld:       LLD-EPIC-LGN-05 v0.1 section 3
 */
export class SelectWorkspaceDto {
  /** The role code (at most 30 characters, as in the role table). */
  @IsString()
  @Length(1, 30)
  roleCode!: string;
}
