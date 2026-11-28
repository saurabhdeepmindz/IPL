/**
 * @file    indian-date.ts
 * @module  CommonModule
 *
 * @description
 * The Indian day. In plain words: the one place that says what "today" is. IPL works in India (IST, UTC plus 5:30), so a
 * date such as the start of a role is the calendar day in India. The date columns are stored as UTC midnight of that day.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @defect  DEF-ADM-001
 */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Start of the Indian day.
 *
 * In plain words: gives the date of today in India as a date at UTC midnight, the way the date columns are compared.
 *
 * @param now The moment to look at (the clock when not given)
 * @returns UTC midnight of the Indian calendar date of `now`
 * @dependencies none
 */
export function startOfIndianDay(now: Date = new Date()): Date {
  const india = new Date(now.getTime() + IST_OFFSET_MS);
  return new Date(Date.UTC(india.getUTCFullYear(), india.getUTCMonth(), india.getUTCDate()));
}
