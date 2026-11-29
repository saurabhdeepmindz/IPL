/**
 * @file    database.ts
 * @module  AuditModule
 *
 * @description
 * Prisma implementation of the audit-log repository. In plain words: the only file in this library that talks to the database.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @epic    EPIC-ADM-01
 * @story   US-ADM01-017
 * @subtask ST-ADM01-000-BE-03
 */

import { Injectable } from '@nestjs/common';
import { Prisma, PrismaService, TransactionContext } from '@libs/database';
import { AuditChain, GENESIS_HASH } from '../../audit-chain';
import { AuditEntry, AuditLogRepository, AuditRow } from './contract';

/**
 * Database implementation of AuditLogRepository.
 *
 * In plain words: inserts into the audit_log table.
 *
 * @rtm
 *   epics:     EPIC-ADM-01
 *   stories:   US-ADM01-017
 *   workflows: AD-03
 *   frd:       FR-043.2
 *   contracts: none
 *   lld:       LLD-EPIC-ADM-01 v0.5 section 6.0
 */
@Injectable()
export class AuditLogDatabaseRepository extends AuditLogRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /** {@inheritDoc AuditLogRepository.add} */
  /**
   * add.
   *
   * In plain words: writes one audit row and links it to the chain of its company (or GLOBAL): the head of the chain is locked, the hash is computed from the head and the row, the row is inserted and the head moves on, all in one transaction, so two writes never take the same place in a chain (decision L-02).
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-006
   * @subtask   ST-SEC01-006-BE-02
   * @ac        AC-SEC-PLT-34, AC-SEC-PLT-36
   * @status    built
   *
   * @param row The row
   * @returns The id of the row
   */
  async add(row: AuditRow): Promise<string> {
    const chain = row.companyCode ?? 'GLOBAL';
    const write = async (tx: Prisma.TransactionClient): Promise<string> => {
      await tx.$executeRaw`INSERT INTO audit_chain_head (chain, last_hash, updated_at) VALUES (${chain}, ${GENESIS_HASH}, now()) ON CONFLICT (chain) DO NOTHING`;
      const heads = await tx.$queryRaw<{ last_hash: string }[]>`SELECT last_hash FROM audit_chain_head WHERE chain = ${chain} FOR UPDATE`;
      const prevHash = heads[0].last_hash;
      // the time is taken after the lock, so the order of the rows follows the order of the chain
      const createdAt = new Date();
      const entryHash = AuditChain.hash(prevHash, { chain, ...row, createdAt, before: row.before ?? null, after: row.after ?? null });
      const created = await tx.auditLog.create({
        data: {
          actor: row.actor,
          companyCode: row.companyCode ?? null,
          kind: row.kind,
          entity: row.entity ?? null,
          entityKey: row.entityKey ?? null,
          before: (row.before ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          after: (row.after ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          reason: row.reason ?? null,
          permissionKey: row.permissionKey ?? null,
          code: row.code ?? null,
          createdAt,
          chain,
          prevHash,
          entryHash,
        },
      });
      await tx.$executeRaw`UPDATE audit_chain_head SET last_hash = ${entryHash}, updated_at = now() WHERE chain = ${chain}`;
      return created.id;
    };
    // DEF-SEC-004: inside a unit of work the audit row joins the transaction of the action; alone it opens its own
    const open = TransactionContext.current();
    return open ? write(open) : this.prisma.raw.$transaction(write);
  }

  async listFor(entity: string, entityKey: string, limit: number): Promise<AuditEntry[]> {
    const rows = await this.prisma.raw.auditLog.findMany({ where: { kind: 'CHANGE', entity, entityKey }, orderBy: { createdAt: 'desc' }, take: limit });
    return rows.map((r) => ({ at: r.createdAt, actor: r.actor, reason: r.reason }));
  }
}
