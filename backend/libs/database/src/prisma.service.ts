/**
 * @file    prisma.service.ts
 * @module  DatabaseModule
 *
 * @description
 * The one place that owns the database connection. In plain words: it connects when the application starts, disconnects when it stops, and hands out two clients.
 * `db` is filtered by the session company (use it in repositories); `raw` is not (seeds and the audit service only).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @epic    EPIC-ADM-01
 * @subtask ST-ADM01-000-BE-02
 */

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { readEnv } from '@config';
import { PrismaClient } from './generated/client';
import { companyFilterExtension } from './extensions/company-filter.extension';
import { TransactionClient, TransactionContext } from './transaction-context';

/**
 * Database service.
 *
 * In plain words: inject this in a repository (`database.ts`) and use `this.prisma.db`. No other file imports Prisma.
 *
 * @rtm
 *   epics:     EPIC-ADM-01
 *   stories:   every back-end story
 *   workflows: none
 *   frd:       none
 *   contracts: none
 *   lld:       LLD-EPIC-ADM-01 v0.5 section 6.0
 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  /** Client without the company filter. Seeds and the audit service only. */
  readonly raw: PrismaClient;
  /** The client filtered by the session company (the one repositories use through `db`). */
  private readonly extended: ReturnType<PrismaClient['$extends']> & PrismaClient;

  constructor() {
    const adapter = new PrismaPg({ connectionString: readEnv('DATABASE_URL') });
    this.raw = new PrismaClient({ adapter });
    this.extended = this.raw.$extends(companyFilterExtension) as unknown as PrismaService['extended'];
  }

  /**
   * Client filtered by the session company.
   *
   * In plain words: inside a unit of work this is the open transaction, so a read after a write of the same action sees the write (DEF-SEC-004); otherwise it is the normal client.
   */
  get db(): ReturnType<PrismaClient['$extends']> & PrismaClient {
    return (TransactionContext.current() as unknown as PrismaService['extended'] | undefined) ?? this.extended;
  }

  /**
   * Run database work in one transaction.
   *
   * In plain words: inside a unit of work this joins the open transaction; alone it opens its own, exactly as `db.$transaction` did before (DEF-SEC-004).
   *
   * @param fn Work to run with the transaction client
   * @returns Whatever `fn` returns
   */
  async transaction<T>(fn: (tx: TransactionClient) => Promise<T>): Promise<T> {
    const open = TransactionContext.current();
    if (open) return fn(open);
    return this.extended.$transaction((tx) => TransactionContext.run(tx as never, () => fn(tx as never)));
  }

  /**
   * Connect when the application starts.
   *
   * In plain words: opens the database connection.
   *
   * @returns Nothing
   * @dependencies PrismaClient.$connect
   */
  async onModuleInit(): Promise<void> {
    await this.raw.$connect();
    this.logger.log('Database connected');
  }

  /**
   * Disconnect when the application stops.
   *
   * In plain words: closes the database connection.
   *
   * @returns Nothing
   * @dependencies PrismaClient.$disconnect
   */
  async onModuleDestroy(): Promise<void> {
    await this.raw.$disconnect();
  }
}
