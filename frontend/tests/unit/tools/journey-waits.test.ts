/**
 * @file    journey-waits.test.ts
 * @module  Tests
 *
 * @description
 * Rule check for the browser journeys (PA-07, DEF-TST-001). In plain words: a journey never waits a fixed time (it waits for the visible state), and a page-load budget in seconds is measured through the shared helper `withinBudget`, which measures twice, so one slow moment under load cannot fail the gate.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @defect  DEF-TST-001
 * @status  built
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const E2E = join(process.cwd(), 'tests', 'e2e');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.ts$/.test(n) ? [p] : [];
  });
const rel = (p: string) => p.replace(process.cwd(), '').replace(/\\/g, '/');
// a short pause inside a polling loop of a helper (it asks again after 500 ms; the loop has its own limit)
const POLLING_HELPERS = ['/tests/e2e/helpers/auth-journey.ts'];

describe('journey rules', () => {
  /**
   * @tc TC-ADM01-002-S01
   * @story US-ADM01-002
   * @ac AC-US002-03
   * @defect DEF-TST-001
   * In plain words: no journey calls waitForTimeout, and a timer pause is allowed only in the polling helpers.
   */
  it('S01 no fixed waits in the journeys', () => {
    const bad: string[] = [];
    for (const f of files(E2E)) {
      const text = readFileSync(f, 'utf8');
      if (/waitForTimeout\(/.test(text)) bad.push(`${rel(f)}: waitForTimeout`);
      if (/setTimeout\(r?,? ?\d+\)|new Promise\(\(r\) => setTimeout/.test(text) && !POLLING_HELPERS.includes(rel(f))) bad.push(`${rel(f)}: timer pause`);
    }
    expect(bad).toEqual([]);
  });

  /**
   * @tc TC-ADM01-002-S02
   * @story US-ADM01-002
   * @ac AC-US002-03
   * @defect DEF-TST-001
   * In plain words: a page-load budget in a journey is never checked with a bare toBeLessThan(number of milliseconds): it goes through withinBudget.
   */
  it('S02 budgets of 1 second or more go through withinBudget', () => {
    const bad: string[] = [];
    for (const f of files(E2E)) {
      if (rel(f).endsWith('/helpers/budget.ts')) continue;
      const text = readFileSync(f, 'utf8');
      if (/toBeLessThan\((?:[1-9]\d{3}|[1-5]\d{4})\)/.test(text)) bad.push(rel(f));
    }
    expect(bad).toEqual([]);
  });
});
