/**
 * @file    budget.ts
 * @module  Tests
 *
 * @description
 * Page-load budget helper for the journeys (PA-07, DEF-TST-001). In plain words: a budget such as "within 3 seconds" is measured up to two times and the lower value counts, so that one slow moment while the whole suite runs does not fail the gate; a page that is really too slow is over the budget both times. The measured value is added to the test as an annotation.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @defect  DEF-TST-001
 * @status  built
 */
import { expect, test } from '@playwright/test';

/**
 * withinBudget.
 *
 * In plain words: runs `measure` (it returns the milliseconds the page needed) once, and a second time only when the first value is over the budget; the lower value must be under the budget.
 *
 * @param measure Opens the page and returns the milliseconds it took
 * @param budgetMs The budget in milliseconds
 * @param reset Optional: brings the page back to its start before the second measurement
 * @returns The value that counted
 */
export async function withinBudget(measure: () => Promise<number>, budgetMs: number, reset?: () => Promise<void>): Promise<number> {
  let ms = await measure();
  if (ms >= budgetMs) {
    if (reset) await reset();
    ms = Math.min(ms, await measure());
  }
  test.info().annotations.push({ type: 'page-load-ms', description: String(ms) });
  expect(ms).toBeLessThan(budgetMs);
  return ms;
}
