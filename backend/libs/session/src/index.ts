/**
 * @file    index.ts
 * @module  SessionModule
 *
 * @description
 * Public exports of the session library. In plain words: the Redis keys of a session, the end service, the idle service, the session guard and the module.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-001, US-LGN04-002
 * @subtask        ST-LGN04-002-BE-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

export * from './session-keys';
export * from './session-end.service';
export * from './session-idle.service';
export * from './session.guard';
export * from './module';
