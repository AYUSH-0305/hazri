import { appData, d, holiday, record, slot, subject } from '@/testing/factories';

import { planDaysOff } from './planner';
import { openRegister } from './schedule';

const monday = d('2026-12-07');
const nextMonday = d('2026-12-14');

const data = appData({
  subjects: [
    subject({ id: 2, name: 'DBMS', openingHeld: 4, openingAttended: 4 }),
    subject({ openingHeld: 4, openingAttended: 3 }),
  ],
  slots: [slot(), slot({ id: 2, subjectId: 2, weekday: 2, weight: 2 })],
});

const plan = (dates: string[], from = data, today = monday) =>
  planDaysOff(openRegister(from), today, new Set(dates.map(d)));

it('changes nothing when no days are picked', () => {
  for (const item of plan([])) {
    expect(item.missed).toBe(0);
    expect(item.after).toEqual(item.before);
  }
});

it('marks the day off absent, and assumes the classes before it are attended', () => {
  const [first, second] = plan([nextMonday]);
  // Mon 7 attended, Tue 8 lab attended, Mon 14 missed.
  expect(first).toMatchObject({ subject: { id: 1 }, missed: 1 });
  expect(first?.after.counts).toEqual({ attended: 4, held: 6 });
  expect(first?.after.tone).toBe('below');
  expect(second?.after.counts).toEqual({ attended: 6, held: 6 });
});

it('does not touch a class that is already marked', () => {
  const marked = { ...data, records: [record()] };
  const [first] = plan([monday], marked);
  expect(first?.after.counts).toEqual(first?.before.counts);
});

it('costs nothing to take a holiday off', () => {
  const [first] = plan([nextMonday], { ...data, holidays: [holiday()] });
  expect(first?.missed).toBe(0);
});
