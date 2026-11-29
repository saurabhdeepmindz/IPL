/**
 * @file    useSessionEndedHandler.ts
 * @module  Auth
 *
 * @description
 * The "session ended" hook. In plain words: tells the shared HTTP client what to do when a call finds the session over: forget the cached answers and open the "session ended" page.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-005
 * @subtask        ST-LGN04-005-FE-01
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/lib/session-ended.handler.ts
 * @lld-synced     v0.2
 * @status         built
 */

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { setSessionEndedHandler } from '@/lib/api-client';
import { isPublic } from '@/constants/routes';
import { SESSION_ENDED_PATH } from '@/lib/session-ended.handler';

/**
 * useSessionEndedHandler.
 *
 * In plain words: registers the handler while the page is open and removes it when the page goes.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-005
 * @subtask   ST-LGN04-005-FE-01
 * @workflow  UF-04
 * @ac        AC-US-LGN04-005-03
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 */
export function useSessionEndedHandler(): void {
  const router = useRouter();
  const queryClient = useQueryClient();
  useEffect(() => {
    setSessionEndedHandler(() => {
      queryClient.clear();
      if (!isPublic(window.location.pathname)) router.replace(SESSION_ENDED_PATH);
    });
    return () => setSessionEndedHandler(null);
  }, [queryClient, router]);
}
