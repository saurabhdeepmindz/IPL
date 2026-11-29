/**
 * @file    company-selection.module.ts
 * @module  AuthCoreModule
 *
 * @description
 * Nest module of the company selection. In plain words: gathers the company selection service and what it needs, so the AMS API imports one module for the `/me` routes.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-27
 *
 * @epic           EPIC-LGN-03
 * @story          US-LGN03-001, US-LGN03-002
 * @subtask        ST-LGN03-001-BE-02
 * @lld            LLD-EPIC-LGN-03 v0.4 §6.0 (see section 6.3)
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-03/LLD-EPIC-LGN-03-Company-year-landing-v0.4.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-03/pseudo-code/libs/core/src/auth/company-selection.module.ts
 * @lld-synced     v0.4
 * @status         built
 */

import { Module } from '@nestjs/common';
import { AuditModule } from '@libs/audit';
import { OrganisationModule } from '@libs/organisation';
import { SettingsModule } from '@libs/settings';
import { UsersModule } from '@libs/users';
import { RedisModule } from '@libs/infrastructure';
import { AuthCoreModule } from './auth-core.module';
import { CompanySelectionService } from './company-selection.service';
import { LandingResolver } from './landing.resolver';
import { SessionContextService } from './session-context.service';
import { WorkspaceService } from './workspace.service';
import { TokenService } from './token.service';

/**
 * CompanySelectionModule.
 *
 * In plain words: provides CompanySelectionService with the organisation, users and settings libraries.
 *
 * @rtm
 *   epics:     EPIC-LGN-03
 *   stories:   US-LGN03-001, US-LGN03-002
 *   workflows: UF-03
 *   contracts: API-ME-01, API-ME-02
 *   ac:        AC-US-LGN03-001-01
 *   lld:       LLD-EPIC-LGN-03 v0.4 section 6.0
 */
@Module({
  imports: [OrganisationModule, UsersModule, SettingsModule, AuditModule, RedisModule, AuthCoreModule],
  providers: [CompanySelectionService, WorkspaceService, SessionContextService, LandingResolver, TokenService],
  exports: [CompanySelectionService, WorkspaceService],
})
export class CompanySelectionModule {}
