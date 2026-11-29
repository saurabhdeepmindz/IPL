/**
 * @file    me-profile.types.ts
 * @module  AuthCoreModule
 *
 * @description
 * Types of the profile answer. In plain words: what the company selection service collects for API-ME-01 (`ProfileInput`) and the body the route returns (`MeProfile`).
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-27
 *
 * @epic           EPIC-LGN-03
 * @story          US-LGN03-001
 * @subtask        ST-LGN03-001-BE-01
 * @contract       API-ME-01
 * @lld            LLD-EPIC-LGN-03 v0.4 §6.0 (see section 6.3)
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-03/LLD-EPIC-LGN-03-Company-year-landing-v0.4.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-03/pseudo-code/libs/core/src/auth/me-profile.types.ts
 * @lld-synced     v0.4
 * @status         built
 */

/** The landing page chosen for the user: the role and the route of its page. */
export interface LandingChoice {
  role: string;
  route: string;
}

/** One company the user can work in today, with the names of the user's roles in it and the landing page the user would get there (UX-LGN-15). */
export interface MeCompany {
  code: string;
  name: string;
  roles: string[];
  landing: LandingChoice;
  /** The Active roles of the user in the company in landing order, each with the page it opens (EPIC-LGN-05). */
  workspaces: WorkspaceItem[];
  /** The role code last used in the company when still held, otherwise null (EPIC-LGN-05). */
  lastWorkspace: string | null;
}

/** One workspace (role) the user can work in. */
export interface WorkspaceItem {
  code: string;
  name: string;
  route: string;
}

/** One financial year of the list; the current one is marked. */
export interface FinancialYearItem {
  label: string;
  current: boolean;
}

/** The company and year of the session; null until a company is chosen. */
export interface SessionContextView {
  companyCode: string;
  financialYear: string;
  /** The active workspace (role code); null when none is chosen yet (EPIC-LGN-05). */
  workspace?: string | null;
}

/** The helpdesk values shown on the no-access page. */
export interface HelpdeskInfo {
  phone: string;
  email: string;
  hours: string;
  /** True while the values are placeholders (IPL has not given the real ones). */
  placeholder: boolean;
}

/** What `CompanySelectionService.profile` collects. */
export interface ProfileInput {
  user: { employeeCode: string; fullName: string; department: string | null; designation: string | null };
  companies: MeCompany[];
  years: FinancialYearItem[];
  context: SessionContextView | null;
  helpdesk: HelpdeskInfo;
}

/** The body of API-ME-01. */
export interface MeProfile {
  employeeCode: string;
  name: string;
  /** Department and designation of the user, or null (UX-LGN-13). */
  department: string | null;
  designation: string | null;
  companies: MeCompany[];
  financialYears: FinancialYearItem[];
  context: SessionContextView | null;
  helpdesk: HelpdeskInfo;
}

/** The body of API-ME-02. */
export interface ContextResult {
  context: SessionContextView;
  landing: LandingChoice;
  /** The role code the session starts in (EPIC-LGN-05). */
  workspace: string;
  accessToken: string;
  expiresIn: number;
}

/** The body of API-ME-03. */
export interface WorkspaceResult {
  workspace: LandingChoice;
  accessToken: string;
  expiresIn: number;
}
