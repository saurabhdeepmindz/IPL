/**
 * @file    no-context.exception.ts
 * @module  AuthCoreModule
 *
 * @description
 * NoContextException. In plain words: 409 NO_CONTEXT: no company is chosen in the session yet.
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

import { ConflictAppException } from '@libs/common';

/**
 * 409 NO_CONTEXT: choose the company and year first (API-ME-02).
 *
 * @story US-LGN05-001
 * @ac    AC-US-LGN05-001-03
 */
export class NoContextException extends ConflictAppException {
  constructor() {
    super('NO_CONTEXT', 'Choose a company and financial year first.');
  }
}
