/**
 * @file    useSelectWorkspace.ts
 * @module  Auth
 *
 * @description
 * Hook of the workspace switch. In plain words: `useSelectWorkspace` saves the workspace chosen in the header, stores it in the session store, clears the cached data and opens the Opening page.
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
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-05/pseudo-code/src/features/auth/hooks/useSelectWorkspace.ts
 * @lld-synced     v0.1
 * @status         built
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import type { ApiError } from '@/lib/errors';
import { useSessionStore } from '@/store/session.store';
import { selectWorkspace } from '../services/workspace.service';
import type { WorkspaceResult } from '../types/me.types';
import { ROUTES } from '@/constants/addressMap';

/**
 * useSelectWorkspace.
 *
 * In plain words: saves the workspace chosen in the header; on success the workspace and its page go into the session store, the cached answers are dropped (the profile then shows the new "last workspace") and the browser opens the Opening page, which opens the page of the workspace. On refusal nothing changes.
 *
 * @epic      EPIC-LGN-05
 * @story     US-LGN05-002
 * @subtask   ST-LGN05-002-FE-01
 * @contract  API-ME-03
 * @ac        AC-US-LGN05-002-01, AC-US-LGN05-002-03
 * @lld       LLD-EPIC-LGN-05 v0.1 §6
 * @status    built
 *
 * @returns The mutation: call `mutate(roleCode)`
 */
export function useSelectWorkspace(): UseMutationResult<WorkspaceResult, ApiError, string> {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setWorkspace = useSessionStore((s) => s.setWorkspace);
  return useMutation<WorkspaceResult, ApiError, string>({
    mutationFn: selectWorkspace,
    onSuccess: async (result) => {
      setWorkspace(result.workspace);
      await queryClient.invalidateQueries();
      router.push(ROUTES.opening);
    },
  });
}
