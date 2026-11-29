/**
 * @file    workspace.service.ts
 * @module  Auth
 *
 * @description
 * Call of the workspace switch. In plain words: one function for the contract API-ME-03, which tells the AMS API which of the user's roles in the company is the active workspace.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-002
 * @subtask        ST-LGN05-002-FE-01
 * @contract       API-ME-03
 * @lld            LLD-EPIC-LGN-05 v0.1 §6a
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-05/pseudo-code/src/features/auth/services/workspace.service.ts
 * @lld-synced     v0.1
 * @status         built
 */

import { api } from '@/lib/api-client';
import { toApiError } from '@/lib/errors';
import { setAccessToken } from '@/lib/token';
import type { WorkspaceResult } from '../types/me.types';

/**
 * selectWorkspace.
 *
 * In plain words: tells the AMS API which of the user's roles in the company is the active workspace; keeps the new access token in memory (the old one stays when the call is refused).
 *
 * @epic      EPIC-LGN-05
 * @story     US-LGN05-002
 * @subtask   ST-LGN05-002-FE-01
 * @contract  API-ME-03
 * @ac        AC-US-LGN05-002-01
 * @lld       LLD-EPIC-LGN-05 v0.1 §6
 * @status    built
 *
 * @param roleCode The role code of the workspace, for example PROCESSOR
 * @returns The data part of the answer: the workspace with its page and the new token
 * @throws ApiError The switch was refused (403 WORKSPACE_NOT_ALLOWED, 409 NO_CONTEXT) or the call failed
 */
export async function selectWorkspace(roleCode: string): Promise<WorkspaceResult> {
  try {
    const result = (await api.put<{ data: WorkspaceResult }>('/me/workspace', { roleCode })).data.data;
    setAccessToken(result.accessToken);
    return result;
  } catch (e) {
    throw toApiError(e);
  }
}
