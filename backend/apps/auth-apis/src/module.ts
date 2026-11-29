/**
 * @file    module.ts
 * @module  AuthApis
 *
 * @description
 * Wires the Auth API. In plain words: the Nest module that joins controllers, services and the library modules of the Auth API.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-26
 *
 * @story          US-LGN01-000
 * @subtask        ST-LGN01-000-BE-01
 * @lld            LLD-EPIC-LGN-01 v0.5 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-01/LLD-EPIC-LGN-01-Sign-in-v0.5.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-01/pseudo-code/apps/auth-apis/src/module.ts
 * @lld-synced     v0.5
 * @status         built
 */

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { configurations } from '@config';
import { validateEnv } from '@config/env.validation';
import { AllFieldsValidationPipe, GlobalExceptionFilter } from '@libs/common';
import { AuthCoreModule, SignInModule } from '@libs/core';
import { DatabaseModule } from '@libs/database';
import { SessionLifecycleModule } from '@libs/session';
import { SettingsModule } from '@libs/settings';
import { AuthController } from './controllers/auth/auth.controller';
import { HealthController } from './controllers/health/health.controller';
import { PasswordController } from './controllers/password/password.controller';
import { SessionController } from './controllers/session/session.controller';
import { AccessTokenGuard } from './guards/access-token.guard';
import { DenyByDefaultGuard } from './guards/deny-by-default.guard';
import { PendingPasswordGuard } from './guards/pending-password.guard';
import { PublicConfigTransformer } from './transformer/public-config.transformer';
import { SignInResponseTransformer } from './transformer/sign-in-response.transformer';

/**
 * AuthApisModule.
 *
 * In plain words: joins the routes and the sign-in services of the Auth API. Later epics add PasswordController (EPIC-LGN-02) and SessionController (EPIC-LGN-04).
 */
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, load: configurations, validate: validateEnv }), DatabaseModule, AuthCoreModule, SignInModule, SessionLifecycleModule, SettingsModule],
  controllers: [AuthController, PasswordController, SessionController, HealthController],
  providers: [
    PublicConfigTransformer,
    PendingPasswordGuard,
    AccessTokenGuard,
    SignInResponseTransformer,
    // Deny by default (EPIC-SEC-01, decision L-01): a route must be marked public or carry a guard of its own.
    { provide: APP_GUARD, useClass: DenyByDefaultGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_PIPE, useClass: AllFieldsValidationPipe },
  ],
})
export class AuthApisModule {}
