import { appData, d, defaultSettings, holiday, record, slot, subject } from '@/testing/factories';

import { classesOn, countsOf, openRegister, targetOf, unitsLeft, unmarkedBefore } from './schedule';
import type { AppData } from './types';

const on = (data: AppData, date: string) => classesOn(openRegister(data), d(date));

describe('classesOn', () => {
  it('lists timetable classes in time order, unmarked', () => {
    const data = appData({
      slots: [slot({ id: 1, startMin: 700, endMin: 760 }), slot({ id: 2 })],
    });
    expect(on(data, '2026-12-07').map((c) => [c.slotId, c.status])).toEqual([
      [2, null],
      [1, null],
    ]);
    expect(on(data, '2026-12-08')).toEqual([]);
  });

  it('shows a mark in place of its timetable class', () => {
    const data = appData({ records: [record({ status: 'absent' })] });
    expect(on(data, '2026-12-07')).toMatchObject([{ slotId: 1, recordId: 1, status: 'absent' }]);
  });

  it('adds extra classes', () => {
    const data = appData({ records: [record({ slotId: null, startMin: 900, endMin: 960 })] });
    expect(on(data, '2026-12-07')).toHaveLength(2);
  });

  it('skips the timetable on holidays but keeps classes already marked', () => {
    const data = appData({
      holidays: [holiday()],
      records: [record({ date: d('2026-12-14') })],
      slots: [slot(), slot({ id: 2, startMin: 700, endMin: 760 })],
    });
    expect(on(data, '2026-12-14').map((c) => c.recordId)).toEqual([1]);
    expect(on(data, '2026-12-21')).toHaveLength(2);
  });

  it('skips the timetable outside the semester, and includes both end dates', () => {
    const settings = {
      ...defaultSettings,
      semesterStart: d('2026-12-07'),
      semesterEnd: d('2026-12-21'),
    };
    const data = appData({ settings });
    expect(on(data, '2026-12-07')).toHaveLength(1);
    expect(on(data, '2026-12-21')).toHaveLength(1);
    expect(on(data, '2026-12-28')).toEqual([]);
  });

  it('ignores days covered by the starting counts', () => {
    const data = appData({
      subjects: [subject({ countFrom: d('2026-12-08') })],
      records: [record()],
    });
    expect(on(data, '2026-12-07')).toEqual([]);
  });
});

describe('countsOf', () => {
  it('adds weights to the starting counts and ignores cancelled and unmarked classes', () => {
    const own = subject({ openingHeld: 20, openingAttended: 15 });
    const data = appData({
      subjects: [own],
      records: [
        record({ id: 1, weight: 2 }),
        record({ id: 2, date: d('2026-12-14'), status: 'absent' }),
        record({ id: 3, date: d('2026-12-21'), status: 'cancelled' }),
        record({ id: 4, slotId: null, status: null }),
        record({ id: 5, subjectId: 2 }),
      ],
    });
    expect(countsOf(data, own)).toEqual({ attended: 17, held: 23 });
  });

  it('does not count a class twice when it is before the count-from date', () => {
    const own = subject({ openingHeld: 5, openingAttended: 5, countFrom: d('2026-12-10') });
    expect(countsOf(appData({ subjects: [own], records: [record()] }), own)).toEqual({
      attended: 5,
      held: 5,
    });
  });
});

it('uses the default target unless the subject has its own', () => {
  expect(targetOf(appData(), subject())).toBe(75);
  expect(targetOf(appData(), subject({ target: 80 }))).toBe(80);
});

describe('unitsLeft', () => {
  it('is unknown without a semester end', () => {
    expect(unitsLeft(openRegister(appData()), subject(), d('2026-12-07'))).toBeNull();
  });

  it('counts unmarked classes by weight, minus holidays', () => {
    const data = appData({
      settings: { ...defaultSettings, semesterEnd: d('2026-12-28') },
      slots: [slot({ weight: 2 })],
      holidays: [holiday()],
      records: [record({ weight: 2 })],
    });
    expect(unitsLeft(openRegister(data), subject(), d('2026-12-07'))).toBe(4);
  });
});

describe('unmarkedBefore', () => {
  it('finds the first unmarked day and leaves out today', () => {
    const data = appData({ records: [record()] });
    expect(unmarkedBefore(openRegister(data), d('2026-12-28'))).toEqual({
      count: 2,
      earliest: '2026-12-14',
    });
  });

  it('is null when everything is marked', () => {
    expect(
      unmarkedBefore(openRegister(appData({ records: [record()] })), d('2026-12-14')),
    ).toBeNull();
  });
});
