/**
 * @file    session-keys.ts
 * @module  SessionModule
 *
 * @description
 * The Redis keys of a session. In plain words: one place that names the keys, so the sign-in, the idle clock, the sign-out and the deactivation all use the same ones.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-001, US-LGN04-002
 * @subtask        ST-LGN04-001-BE-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

/** The session record: user, company, year, workspace, refresh hash. */
export const sessionKey = (sid: string): string => `session:${sid}`;
/** The refresh value (stored as a hash) and the session it belongs to. */
export const refreshKey = (hash: string): string => `refresh:${hash}`;
/** The idle clock: it lives as long as the idle time; when it is gone the session has timed out. */
export const idleKey = (sid: string): string => `idle:${sid}`;
/** The list of the open sessions of a user. */
export const userSessionsKey = (userId: string): string => `usersessions:${userId}`;
