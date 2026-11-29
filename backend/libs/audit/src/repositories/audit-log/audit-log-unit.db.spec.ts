/**
 * @file           audit-log-unit.db.spec.ts
 * @module         AuditModule
 *
 * @description
 * Test of the audit repository inside an open unit of work on the real database (Jest). Written before the code. In plain words: an audit row written inside a unit disappears when the unit fails, and a data write made through the same unit disappears with it.
 *
 * @author         Deepmindz AMS team
 * @version        0.1.0
 * @since          2026-11-29
 *
 * @defect         DEF-SEC-004
 * @story          US-SEC01-013
 * @subtask        ST-SEC01-013-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.9 §6.16
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.9.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/audit/src/repositories/audit-log/audit-log-unit.db.spec.ts
 * @lld-synced     v0.9
 * @status         built
 */

import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { configurations } from '@config';
import { UnitOfWork } from '@libs/common';
import { DatabaseModule, PrismaService } from '@libs/database';
import { AuditModule } from '../../module';
import { AuditService } from '../../services/audit.service';

const key = `unit-${Math.random().toString(36).slice(2, 10)}`;

/**
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 * Supporting test of TC-SEC01-013-S02 on the real database.
 */
describe('AuditLogDatabaseRepository inside a unit of work', () => {
  let prisma: PrismaService;
  let audit: AuditService;
  let unit: UnitOfWork;

  beforeAll(async () => {
    const ref = await Test.createTestingModule({ imports: [ConfigModule.forRoot({ isGlobal: true, load: configurations }), DatabaseModule, AuditModule] }).compile();
    await ref.init();
    prisma = ref.get(PrismaService);
    audit = ref.get(AuditService);
    unit = ref.get(UnitOfWork);
  });

  afterAll(async () => {
    await prisma.raw.auditLog.deleteMany({ where: { entityKey: { startsWith: key } } });
    await prisma.raw.company.deleteMany({ where: { code: { startsWith: 'ZU' } } });
    await prisma.onModuleDestroy();
  });

  const rows = (suffix: string) => prisma.raw.auditLog.count({ where: { entityKey: `${key}-${suffix}` } });

  it('keeps the audit row and the data write when the unit succeeds', async () => {
    await unit.run(async () => {
      await prisma.transaction((tx) => tx.company.create({ data: { code: 'ZU1', name: 'Unit test company one' } }));
      await audit.recordChange({ actor: 'spec', entity: 'Spec', entityKey: `${key}-ok`, after: { ok: true }, reason: 'unit test' });
    });
    expect(await rows('ok')).toBe(1);
    expect(await prisma.raw.company.count({ where: { code: 'ZU1' } })).toBe(1);
  });

  it('removes the audit row and the data write together when the unit fails', async () => {
    await expect(
      unit.run(async () => {
        await prisma.transaction((tx) => tx.company.create({ data: { code: 'ZU2', name: 'Unit test company two' } }));
        await audit.recordChange({ actor: 'spec', entity: 'Spec', entityKey: `${key}-fail`, after: { ok: false }, reason: 'unit test' });
        throw new Error('a later step failed');
      }),
    ).rejects.toThrow('a later step failed');
    expect(await rows('fail')).toBe(0);
    expect(await prisma.raw.company.count({ where: { code: 'ZU2' } })).toBe(0);
  });

  it('without a unit the audit row is written on its own, as before', async () => {
    await audit.recordChange({ actor: 'spec', entity: 'Spec', entityKey: `${key}-alone`, after: {}, reason: 'unit test' });
    expect(await rows('alone')).toBe(1);
  });
});
