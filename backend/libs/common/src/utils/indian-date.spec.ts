/**
 * @file    indian-date.spec.ts
 * @module  CommonModule
 *
 * @description
 * Tests of the Indian day. In plain words: "today" is the calendar day in India (IST, UTC plus 5:30), also in the five and a half hours after midnight in India when it is still the day before in UTC (DEF-ADM-001).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @defect  DEF-ADM-001
 */

import { startOfIndianDay } from './indian-date';

describe('startOfIndianDay (DEF-ADM-001)', () => {
  it('gives the Indian date when it is already the next day in India but still the day before in UTC', () => {
    expect(startOfIndianDay(new Date('2026-11-28T19:00:00Z')).toISOString()).toBe('2026-11-29T00:00:00.000Z');
    expect(startOfIndianDay(new Date('2026-11-28T18:30:00Z')).toISOString()).toBe('2026-11-29T00:00:00.000Z');
  });

  it('gives the same date when it is the same day in India and in UTC', () => {
    expect(startOfIndianDay(new Date('2026-11-28T18:29:59Z')).toISOString()).toBe('2026-11-28T00:00:00.000Z');
    expect(startOfIndianDay(new Date('2026-11-29T00:00:00Z')).toISOString()).toBe('2026-11-29T00:00:00.000Z');
    expect(startOfIndianDay(new Date('2026-11-29T12:00:00Z')).toISOString()).toBe('2026-11-29T00:00:00.000Z');
  });

  it('handles the end of a month and of a year', () => {
    expect(startOfIndianDay(new Date('2026-12-31T20:00:00Z')).toISOString()).toBe('2027-01-01T00:00:00.000Z');
    expect(startOfIndianDay(new Date('2027-02-28T18:30:00Z')).toISOString()).toBe('2027-03-01T00:00:00.000Z');
  });

  it('uses the clock when no time is given', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-28T19:30:00Z'));
    expect(startOfIndianDay().toISOString()).toBe('2026-11-29T00:00:00.000Z');
    jest.useRealTimers();
  });
});
