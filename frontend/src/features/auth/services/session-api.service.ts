/**
 * @file    session-api.service.ts
 * @module  Auth
 *
 * @description
 * Calls of the session. In plain words: reads the idle times (API-SES-03), keeps the session alive (API-SES-02) and ends it on the server (API-SES-01). The first two go through the shared client, so an access token that has run out is renewed first.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004, US-LGN04-006
 * @subtask        ST-LGN04-004-FE-01
 * @contract       API-SES-01, API-SES-02, API-SES-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/services/session-api.service.ts
 * @lld-synced     v0.2
 * @status         built
 */

import { api } from '@/lib/api-client';
import { env } from '@/lib/env';
import { toApiError } from '@/lib/errors';
import { getAccessToken } from '@/lib/token';

/** The idle time, the warning time and the seconds left (API-SES-03). */
export interface SessionStatus {
  idleSeconds: number;
  warnSeconds: number;
  remainingSeconds: number;
}

const auth = (path: string): string => `${env.NEXT_PUBLIC_AUTH_API_BASE_URL}${path}`;

/**
 * getSession.
 *
 * In plain words: asks the server how long the session has left. It does not restart the clock.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-004
 * @subtask   ST-LGN04-004-FE-01
 * @contract  API-SES-03
 * @ac        AC-US-LGN04-004-01
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @returns The three numbers
 * @throws ApiError 401 SESSION_ENDED when the session is over; 409 NO_SESSION_CLOCK for a development token
 */
export async function getSession(): Promise<SessionStatus> {
  try {
    return (await api.get<{ data: SessionStatus }>(auth('/auth/session'))).data.data;
  } catch (e) {
    throw toApiError(e);
  }
}

/**
 * keepAlive.
 *
 * In plain words: tells the server the user is still there; the idle clock starts again.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-004
 * @subtask   ST-LGN04-004-FE-01
 * @contract  API-SES-02
 * @ac        AC-US-LGN04-004-03
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @returns The seconds until the session would end again
 * @throws ApiError 401 SESSION_ENDED when the session is over
 */
export async function keepAlive(): Promise<{ expiresInSeconds: number }> {
  try {
    return (await api.post<{ data: { expiresInSeconds: number } }>(auth('/auth/session/keep-alive'))).data.data;
  } catch (e) {
    throw toApiError(e);
  }
}

/**
 * signOutOnServer.
 *
 * In plain words: ends the session on the server (the token is read now, so the caller may clear it right after). The refresh cookie travels with the call, so it works even when the access token has run out.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-006
 * @subtask   ST-LGN04-004-FE-01
 * @contract  API-SES-01
 * @ac        AC-US-LGN04-006-02
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 */
export async function signOutOnServer(): Promise<void> {
  const token = getAccessToken();
  // a plain call: no refresh and no retry, so a sign-out never turns into "session ended"
  const { default: axios } = await import('axios');
  await axios.post(auth('/auth/sign-out'), undefined, { withCredentials: true, ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}) });
}
