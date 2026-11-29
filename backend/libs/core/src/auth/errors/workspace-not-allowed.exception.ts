/**
 * @file    workspace-not-allowed.exception.ts
 * @module  AuthCoreModule
 *
 * @description
 * WorkspaceNotAllowedException. In plain words: 403 WORKSPACE_NOT_ALLOWED: the user does not hold that role in the company of the session.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-001
 * @subtask        ST-LGN05-001-BE-02
 * @lld            LLD-EPIC-LGN-05 v0.1 §3
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @status         built
 */

import { ForbiddenAppException } from '@libs/common';

/**
 * 403 WORKSPACE_NOT_ALLOWED: the role is not an Active role of the user in this company today.
 *
 * @story US-LGN05-001
 * @ac    AC-US-LGN05-001-02
 */
export class WorkspaceNotAllowedException extends ForbiddenAppException {
  constructor() {
    super('WORKSPACE_NOT_ALLOWED', 'You do not hold this role in this company.');
  }
}
