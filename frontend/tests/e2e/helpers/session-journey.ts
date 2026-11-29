/**
 * @file    session-journey.ts
 * @module  Tests
 *
 * @description
 * Helpers of the session journeys. In plain words: finds the session id of the browser, shortens its idle clock in Redis (a journey cannot wait 30 minutes) and reads the idle status.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-002
 * @subtask        ST-LGN04-007-IN-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.2
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @lld-synced     v0.2
 * @status         built
 */

import { execSync } from 'node:child_process';
import type { Page } from '@playwright/test';
import { AUTH } from './auth-journey';

const REDIS = process.env.E2E_REDIS_EXEC ?? 'docker exec backend-redis-1 redis-cli';
const PREFIX = process.env.REDIS_PREFIX ?? 'ams';

/** A fresh access token of the browser (the cookie renews it) and the session id inside it. */
export async function sessionOf(page: Page): Promise<{ token: string; sid: string }> {
  const res = await page.request.post(`${AUTH}/auth/refresh`);
  const token = ((await res.json()) as { data: { accessToken: string } }).data.accessToken;
  const sid = (JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { sid: string }).sid;
  return { token, sid };
}

/** Shortens the idle clock of a session to `seconds`. */
export function setIdle(sid: string, seconds: number): void {
  const out = execSync(`${REDIS} EXPIRE ${PREFIX}:idle:${sid} ${seconds}`).toString().trim();
  if (out !== '1') throw new Error(`no idle clock for ${sid}: ${out}`);
}

/** Takes the idle clock away at once: the session has timed out (a clock set to 1 second can be restarted by a late call of the page before it runs out). */
export function killIdle(sid: string): void {
  execSync(`${REDIS} DEL ${PREFIX}:idle:${sid}`);
}

/** Keeps a list of the calls and page changes of a page, so a failing journey can say what it saw. */
export function traceCalls(page: Page): { lines: string[]; failWith: (message: string) => never } {
  const t0 = Date.now();
  const lines: string[] = [];
  page.on('response', (r) => {
    if (r.url().includes('/api/v1')) lines.push(`T+${Date.now() - t0} ${r.status()} ${r.request().method()} ${r.url().slice(22, 70)}`);
  });
  page.on('framenavigated', (f) => lines.push(`T+${Date.now() - t0} NAV ${f.url()}`));
  const failWith = (message: string): never => {
    throw new Error([message, ...lines].join(String.fromCharCode(10)));
  };
  return { lines, failWith };
}

/** The idle status as the server sees it (does not restart the clock). */
export async function idleStatus(page: Page, token: string): Promise<{ remainingSeconds: number; idleSeconds: number }> {
  const res = await page.request.get(`${AUTH}/auth/session`, { headers: { Authorization: `Bearer ${token}` } });
  return ((await res.json()) as { data: { remainingSeconds: number; idleSeconds: number } }).data;
}
