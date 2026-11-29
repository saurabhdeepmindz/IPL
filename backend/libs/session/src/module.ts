/**
 * @file    module.ts
 * @module  SessionModule
 *
 * @description
 * Session module. In plain words: provides the session end service, the idle service and the session guard to the APIs and to the users library.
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

import { Module } from '@nestjs/common';
import { AuditModule } from '@libs/audit';
import { RedisModule } from '@libs/infrastructure';
import { SettingsModule } from '@libs/settings';
import { SessionEndService } from './session-end.service';
import { SessionGuard } from './session.guard';
import { SessionIdleService } from './session-idle.service';

/**
 * SessionLifecycleModule.
 *
 * In plain words: the module of the session classes
 *
 * @rtm
 *   epics:     EPIC-LGN-04
 *   stories:   US-LGN04-001, US-LGN04-002
 *   workflows: UF-04
 *   frd:       FR-041.5
 *   ac:        AC-US-LGN04-001-01, AC-US-LGN04-002-01
 *   lld:       LLD-EPIC-LGN-04 v0.2 section 6.0
 */
@Module({
  imports: [AuditModule, RedisModule, SettingsModule],
  providers: [SessionEndService, SessionIdleService, SessionGuard],
  exports: [SessionEndService, SessionIdleService, SessionGuard],
})
export class SessionLifecycleModule {}
