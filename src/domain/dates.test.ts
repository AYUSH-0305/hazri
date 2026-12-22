import * as fc from 'fast-check';

import {
  addDays,
  datesFrom,
  formatLong,
  formatTime,
  isLocalDate,
  localDateOf,
  makeDate,
  minuteOfDay,
  shiftMonth,
  toMoment,
  weekdayOf,
  weeksOf,
} from './dates';

const d = makeDate;
const anyDate = fc.integer({ min: 0, max: 40000 }).map((n) => addDays(d(1970, 1, 1), n));

describe('local dates', () => {
  it('uses the phone clock, so a late-night class keeps its date', () => {
    expect(localDateOf(new Date(2026, 11, 23, 23, 59))).toBe('2026-12-23');
    expect(localDateOf(new Date(2026, 11, 24, 0, 1))).toBe('2026-12-24');
  });

  it('survives a trip through a moment in any time zone', () => {
    fc.assert(
      // Before 1 am some zones skip an hour for daylight saving, so start at 4 am.
      fc.property(anyDate, fc.integer({ min: 240, max: 1439 }), (date, minutes) => {
        const moment = toMoment(date, minutes);
        expect(localDateOf(moment)).toBe(date);
        expect(minuteOfDay(moment)).toBe(minutes);
      }),
    );
  });

  it('adds days across months, years and leap days', () => {
    expect(addDays(d(2026, 12, 31), 1)).toBe('2027-01-01');
    expect(addDays(d(2028, 2, 28), 1)).toBe('2028-02-29');
    expect(addDays(d(2026, 3, 1), -1)).toBe('2026-02-28');
  });

  it('undoes itself, and moves the weekday along', () => {
    fc.assert(
      fc.property(anyDate, fc.integer({ min: 0, max: 800 }), (date, n) => {
        expect(addDays(addDays(date, n), -n)).toBe(date);
        expect(weekdayOf(addDays(date, n))).toBe(((weekdayOf(date) - 1 + n) % 7) + 1);
      }),
    );
  });

  it('knows real weekdays', () => {
    expect(weekdayOf(d(1970, 1, 1))).toBe(4);
    expect(weekdayOf(d(2026, 12, 23))).toBe(3);
    expect(formatLong(d(2026, 12, 23))).toBe('Wednesday 23 December');
  });

  it.each([
    '2026-02-29',
    '2026-13-01',
    '2026-00-10',
    '2026-1-1',
    '2026-04-31',
    '',
    '2026-12-23T00',
  ])('rejects %j', (text) => expect(isLocalDate(text)).toBe(false));

  it('accepts a leap day', () => expect(isLocalDate('2028-02-29')).toBe(true));

  it('lists both ends of a range, and nothing for a backwards one', () => {
    expect([...datesFrom(d(2026, 12, 30), d(2027, 1, 1))]).toHaveLength(3);
    expect([...datesFrom(d(2027, 1, 1), d(2026, 12, 30))]).toEqual([]);
  });
});

describe('months', () => {
  it('moves across years', () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it('lays out December 2026 from Tuesday to Thursday', () => {
    const weeks = weeksOf({ year: 2026, month: 12 });
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, ...[1, 2, 3, 4, 5, 6].map((day) => d(2026, 12, day))]);
    expect(weeks[4]?.[3]).toBe('2026-12-31');
    expect(weeks[4]?.[4]).toBeNull();
  });
});

it('writes times on a 12-hour clock', () => {
  expect([0, 545, 720, 1439].map(formatTime)).toEqual([
    '12:00 am',
    '9:05 am',
    '12:00 pm',
    '11:59 pm',
  ]);
});
