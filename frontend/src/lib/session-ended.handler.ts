/**
 * @file    session-ended.handler.ts
 * @module  Session
 *
 * @description
 * The end of a session in the browser. In plain words: clears the token, the marker cookie and the session store and goes to the "session ended" page, once, and only when somebody was signed in.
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

import { isPublic } from '@/constants/routes';
import { clearAccessToken, clearSessionMarker } from '@/lib/token';
import { useSessionStore } from '@/store/session.store';

/** The page that says the session has ended. */
export const SESSION_ENDED_PATH = '/session-ended';

/**
 * onSessionEnded.
 *
 * In plain words: ends the session in this browser. It goes to the page only if somebody was signed in and the browser is not on a public page (the sign-in page, the session-ended page itself and the like), so it can never loop and never pulls a person away from the sign-in page.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-005
 * @subtask   ST-LGN04-005-FE-01
 * @ac        AC-US-LGN04-005-03
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @param go Opens a page (the router)
 * @param currentPath The page the browser is on
 */
export function onSessionEnded(go: (path: string) => void, currentPath: string): void {
  const wasSignedIn = useSessionStore.getState().status === 'signedIn';
  clearAccessToken();
  clearSessionMarker();
  useSessionStore.getState().signOut();
  if (wasSignedIn && !isPublic(currentPath)) go(SESSION_ENDED_PATH);
}
