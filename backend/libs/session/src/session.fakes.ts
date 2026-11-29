/**
 * @file    session.fakes.ts
 * @module  SessionModule
 *
 * @description
 * Test helpers of the session classes. In plain words: a Redis stand-in that keeps the life of every key and a clock the test can move forward.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-002
 * @subtask        ST-LGN04-002-BE-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.0
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

/** A Redis stand-in with lives: `advance(seconds)` moves the clock and a key whose life has passed is gone. */
export class ClockRedis {
  now = 0;
  private readonly store = new Map<string, { value: unknown; until: number }>();

  advance(seconds: number): void {
    this.now += seconds;
  }

  async getJson<T>(key: string): Promise<T | null> {
    const e = this.store.get(key);
    if (!e || e.until <= this.now) return null;
    return JSON.parse(JSON.stringify(e.value)) as T;
  }

  async setJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.store.set(key, { value: JSON.parse(JSON.stringify(value)), until: this.now + ttlSeconds });
  }

  async ttl(key: string): Promise<number> {
    const e = this.store.get(key);
    if (!e || e.until <= this.now) return -2;
    return e.until - this.now;
  }

  async deleteKey(key: string): Promise<void> {
    this.store.delete(key);
  }

  keys(): string[] {
    return [...this.store.keys()].filter((k) => (this.store.get(k) as { until: number }).until > this.now);
  }
}

/** An audit stand-in that keeps what is written. */
export function auditStandIn() {
  const rows: Record<string, unknown>[] = [];
  return { rows, recordChange: async (r: Record<string, unknown>) => { rows.push(r); return 'audit-1'; } };
}

/** A settings stand-in: 30 minutes idle, warning 5 minutes before (the defaults). */
export const settingsStandIn = { getNumber: (key: string): number => (key === 'session.idleSeconds' ? 1800 : 300) };

/** The session record of a user as the sign-in writes it. */
export function recordOf(over: Record<string, unknown> = {}) {
  return { userId: 'user-a', employeeCode: '10234', departmentId: null, company: 'IPL', refreshHash: 'rh-1', ...over };
}
