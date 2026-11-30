/**
 * @file    token.ts
 * @module  ApiClient
 *
 * @description
 * Keeps the access token in memory only. In plain words: the token is lost when the tab closes, on purpose; it is never written to localStorage or sessionStorage (Standard section 9.5).
 * The refresh token is never seen here: the browser keeps it in an HTTP-only cookie.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @epic    EPIC-ADM-01
 * @subtask ST-ADM01-000-FE-02
 */

let accessToken: string | null = null;
/** True from the user's own sign-out click until the next sign-in (DEF-LGN-002). */
let signingOut = false;

/**
 * Read the access token.
 *
 * In plain words: the short-lived token the API client attaches to calls.
 *
 * @returns The token, or null when signed out
 */
export function getAccessToken(): string | null {
  return accessToken;
}

/**
 * Keep a new access token.
 *
 * In plain words: remembers the token for this tab only.
 *
 * @param token The new access token
 */
export function setAccessToken(token: string): void {
  accessToken = token;
  signingOut = false;
}

/**
 * Forget the access token.
 *
 * In plain words: used when the user signs out or the session ends.
 */
export function clearAccessToken(): void {
  accessToken = null;
}

/**
 * Remove the session marker cookie.
 *
 * In plain words: the sign-in leaves a readable marker `ams_session` that the route gate looks for; a browser-side sign-out removes it so the gate lets the user reach the sign-in page. (The server session itself is ended by EPIC-LGN-04.)
 */
export function clearSessionMarker(): void {
  if (typeof document !== 'undefined') document.cookie = 'ams_session=; Max-Age=0; Path=/';
}

/**
 * Note that the user chose to sign out.
 *
 * In plain words: calls that are still on their way when the user clicks Sign out must not turn it into "session ended"; the shared client looks at this mark. The mark is memory only and the next sign-in clears it.
 *
 * @story US-LGN04-007
 * @defect DEF-LGN-002
 */
export function markSigningOut(): void {
  signingOut = true;
}

/**
 * Tell whether the user chose to sign out.
 *
 * @returns True between the sign-out click and the next sign-in
 * @defect DEF-LGN-002
 */
export function isSigningOut(): boolean {
  return signingOut;
}
