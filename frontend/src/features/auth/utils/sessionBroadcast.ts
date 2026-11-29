/**
 * @file    sessionBroadcast.ts
 * @module  Auth
 *
 * @description
 * Cross-tab messages of the session. In plain words: a sign-out or a "stay signed in" in one tab is told to the other tabs of the same browser through the channel `ams-session`.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-006
 * @subtask        ST-LGN04-006-FE-01
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/sessionBroadcast.ts
 * @lld-synced     v0.2
 * @status         built
 */

/** What one tab tells the others. */
export type SessionMessage = 'signed-out' | 'stay';

const CHANNEL = 'ams-session';

/**
 * announce.
 *
 * In plain words: tells the other tabs; nothing happens in a browser without the channel.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-006
 * @subtask   ST-LGN04-006-FE-01
 * @ac        AC-US-LGN04-006-03
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @param message What happened
 */
export function announce(message: SessionMessage): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage(message);
  channel.close();
}

/**
 * listen.
 *
 * In plain words: calls the function when another tab announces something.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-006
 * @subtask   ST-LGN04-006-FE-01
 * @ac        AC-US-LGN04-006-03
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @param handler Called with the message
 * @returns A function that stops listening
 */
export function listen(handler: (message: SessionMessage) => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => undefined;
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (e: MessageEvent<SessionMessage>) => handler(e.data);
  return () => channel.close();
}
