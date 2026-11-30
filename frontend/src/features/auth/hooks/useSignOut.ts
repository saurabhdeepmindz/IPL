/**
 * @file    useSignOut.ts
 * @module  Auth
 *
 * @description
 * The browser-side sign-out. In plain words: forgets the access token, removes the session marker cookie, clears the session store and every cached answer (so the next user never sees the data of the last one), and opens the sign-in page. The server session is ended by EPIC-LGN-04.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-27
 *
 * @epic           EPIC-LGN-03
 * @story          US-LGN03-004
 * @subtask        ST-LGN03-004-FE-02
 * @screen         LGN-09, LGN-10
 * @lld            LLD-EPIC-LGN-03 v0.5 §6.1 (see sections 6.4 and 6.4a)
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-03/LLD-EPIC-LGN-03-Company-year-landing-v0.5.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-03/pseudo-code/src/features/auth/hooks/useSignOut.ts
 * @lld-synced     v0.5
 * @status         built
 */
'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { clearAccessToken, clearSessionMarker, markSigningOut } from '@/lib/token';
import { useSessionStore } from '@/store/session.store';
import { signOutOnServer } from '../services/session-api.service';
import { announce } from '../utils/sessionBroadcast';

/**
 * useSignOut.
 *
 * In plain words: returns the function that signs the user out: the server ends the session, the browser forgets it, the other tabs follow, and the "signed out" page opens.
 *
 * @epic      EPIC-LGN-03
 * @story     US-LGN03-004
 * @subtask   ST-LGN03-004-FE-02
 * @workflow  UF-03
 * @screen    LGN-09, LGN-10
 * @ac        AC-US-LGN03-004-01
 * @lld       LLD-EPIC-LGN-03 v0.5 §6.1
 * @status    built
 *
 * @returns A function with no arguments
 */
export function useSignOut(): () => void {
  const router = useRouter();
  const queryClient = useQueryClient();
  return () => {
    markSigningOut(); // DEF-LGN-002: first, so late calls cannot turn the sign-out into "session ended"
    // the server ends the session (the token is read at once, so it may be cleared next); a failed call still signs out in this browser
    void signOutOnServer().catch(() => undefined);
    clearAccessToken();
    clearSessionMarker();
    useSessionStore.getState().signOut();
    queryClient.clear();
    announce('signed-out');
    router.push('/signed-out');
  };
}
