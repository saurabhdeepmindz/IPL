/**
 * @file           prisma-unit-of-work.spec.ts
 * @module         DatabaseModule
 *
 * @description
 * Unit tests of the unit of work (Jest). Written before the code. In plain words: one transaction for a whole action; inside it, repositories join instead of opening another.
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
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/database/src/prisma-unit-of-work.spec.ts
 * @lld-synced     v0.9
 * @status         built
 */

import { PrismaService } from './prisma.service';
import { PrismaUnitOfWork } from './prisma-unit-of-work';
import { TransactionContext } from './transaction-context';

/**
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 * Supporting unit tests of TC-SEC01-013-S02.
 */
describe('PrismaUnitOfWork and PrismaService.transaction', () => {
  const build = () => {
    const tx = { marker: 'transaction client' };
    const db = { $transaction: jest.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)) };
    const prisma = Object.create(PrismaService.prototype) as PrismaService;
    (prisma as unknown as { extended: unknown }).extended = db;
    return { tx, db, prisma, unit: new PrismaUnitOfWork(prisma) };
  };

  it('opens one transaction for the whole action and keeps it for the code inside', async () => {
    const { tx, db, unit } = build();
    expect(TransactionContext.current()).toBeUndefined();
    const seen = await unit.run(async () => TransactionContext.current());
    expect(seen).toBe(tx);
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(TransactionContext.current()).toBeUndefined();
  });

  it('joins an open transaction instead of opening a second one', async () => {
    const { db, unit } = build();
    await unit.run(async () => unit.run(async () => unit.run(async () => undefined)));
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });

  it('PrismaService.transaction joins inside a unit and opens its own when alone', async () => {
    const { tx, db, prisma, unit } = build();
    const alone = await prisma.transaction(async (t) => t);
    expect(alone).toBe(tx);
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    await unit.run(async () => {
      expect(await prisma.transaction(async (t) => t)).toBe(tx);
    });
    expect(db.$transaction).toHaveBeenCalledTimes(2);
  });

  it('inside a unit prisma.db is the open transaction, so a read after a write sees the write; outside it is the normal client', async () => {
    const { tx, db, prisma, unit } = build();
    (db as Record<string, unknown>).marker = 'normal client';
    expect((prisma.db as unknown as { marker: string }).marker).toBe('normal client');
    await unit.run(async () => {
      expect(prisma.db as unknown).toBe(tx);
    });
    expect((prisma.db as unknown as { marker: string }).marker).toBe('normal client');
  });

  it('lets an error leave the unit and clears the context', async () => {
    const { unit } = build();
    await expect(unit.run(async () => { throw new Error('the audit write failed'); })).rejects.toThrow('the audit write failed');
    expect(TransactionContext.current()).toBeUndefined();
  });
});
