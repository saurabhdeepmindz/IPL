/**
 * @file    me.types.ts
 * @module  Auth
 *
 * @description
 * Types of the company screens. In plain words: shapes of the answers of API-ME-01 and API-ME-02 and the input of the choice.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-26
 *
 * @epic           EPIC-LGN-03
 * @story          US-LGN03-003, US-LGN03-004, US-LGN03-005
 * @subtask        ST-LGN03-003-FE-01
 * @lld            LLD-EPIC-LGN-03 v0.4 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-03/LLD-EPIC-LGN-03-Company-year-landing-v0.4.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-03/pseudo-code/src/features/auth/types/me.types.ts
 * @lld-synced     v0.4
 * @status         built
 */

/**
 * me.types.
 *
 * In plain words: types
 *
 * @rtm
 *   epics:     EPIC-LGN-03
 *   stories:   US-LGN03-003, US-LGN03-004, US-LGN03-005
 *   workflows: UF-03
 *   contracts: API-ME-01, API-ME-02, API-ME-03
 *   ac:        AC-US-LGN03-003-01
 *   lld:       LLD-EPIC-LGN-03 v0.4 section 6.1
 */

/** The landing page chosen for the user: the role and the route of its page. */
export interface Landing {
  role: string;
  route: string;
}

/** One workspace (role) of the user in a company and the page it opens (EPIC-LGN-05). */
export interface WorkspaceItem {
  code: string;
  name: string;
  route: string;
}

/** One company the user can work in today, with the names of the user's roles in it and the page AMS opens there (UX-LGN-15). */
export interface MeCompany {
  code: string;
  name: string;
  roles: string[];
  landing: Landing;
  /** The Active roles in landing order, each with its page (EPIC-LGN-05). */
  workspaces: WorkspaceItem[];
  /** The role last used in the company when still held, otherwise null (EPIC-LGN-05). */
  lastWorkspace: string | null;
}

/** One financial year of the list; the current one is marked. */
export interface FinancialYear {
  label: string;
  current: boolean;
}

/** The company and year of the session. */
export interface SessionContext {
  companyCode: string;
  financialYear: string;
  /** The active workspace (role code); absent or null before one is chosen (EPIC-LGN-05). */
  workspace?: string | null;
}

/** The helpdesk values of the no-access page. */
export interface Helpdesk {
  phone: string;
  email: string;
  hours: string;
  placeholder: boolean;
}

/** The answer of API-ME-01 (data part). */
export interface MeProfile {
  employeeCode: string;
  name: string;
  /** Department and designation, or null (UX-LGN-13). */
  department: string | null;
  designation: string | null;
  companies: MeCompany[];
  financialYears: FinancialYear[];
  context: SessionContext | null;
  helpdesk: Helpdesk;
}

/** The body of the call API-ME-02. */
export interface ContextInput {
  companyCode: string;
  financialYear: string;
}

/** The answer of API-ME-02 (data part). */
export interface ContextResult {
  context: SessionContext;
  landing: Landing;
  /** The role code the session starts in (EPIC-LGN-05). */
  workspace?: string;
  accessToken: string;
  expiresIn: number;
}

/** The answer of API-ME-03 (data part): the workspace now active, with the page it opens, and a new token. */
export interface WorkspaceResult {
  workspace: Landing;
  accessToken: string;
  expiresIn: number;
}
