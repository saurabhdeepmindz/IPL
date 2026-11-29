/**
 * @file    module.ts
 * @module  DatabaseModule
 *
 * @description
 * Database access: the Prisma service and its client extensions. In plain words: the switch that makes this library available to an application.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @epic    EPIC-ADM-01
 * @subtask ST-ADM01-000-BE-01
 */

import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { UnitOfWork } from '@libs/common';
import { PrismaUnitOfWork } from './prisma-unit-of-work';

/**
 * Nest module of the database library.
 *
 * In plain words: other parts import this module to use the library.
 *
 * @rtm
 *   epics:     EPIC-ADM-01
 *   stories:   none (foundation work package)
 *   workflows: none
 *   frd:       none
 *   contracts: none
 *   lld:       LLD-EPIC-ADM-01 v0.5 section 6.0
 */
@Global()
@Module({ providers: [PrismaService, { provide: UnitOfWork, useClass: PrismaUnitOfWork }], exports: [PrismaService, UnitOfWork] })
export class DatabaseModule {}
