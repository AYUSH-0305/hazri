import { appData, d, defaultSettings, holiday, record, slot } from '@/testing/factories';

import { planReminders } from './reminders';
import { openRegister } from './schedule';
import type { AppData } from './types';

const on = { ...defaultSettings, reminderOn: true, reminderDelayMin: 15 };
const morning = new Date(2026, 11, 7, 8, 0);
const plan = (over: Partial<AppData>, now = morning) =>
  planReminders(openRegister(appData({ settings: on, ...over })), now);

it('is empty when switched off', () => {
  expect(plan({ settings: defaultSettings })).toEqual([]);
});

it('fires after the last class of each day in the next two weeks', () => {
  const slots = [slot(), slot({ id: 2, startMin: 840, endMin: 900 })];
  expect(plan({ slots })).toEqual([
    { date: '2026-12-07', at: new Date(2026, 11, 7, 15, 15), unmarked: 2 },
    { date: '2026-12-14', at: new Date(2026, 11, 14, 15, 15), unmarked: 2 },
  ]);
});

it('skips days that are marked, over or on holiday', () => {
  expect(plan({ records: [record()] }).map((r) => r.date)).toEqual(['2026-12-14']);
  expect(plan({}, new Date(2026, 11, 7, 10, 15)).map((r) => r.date)).toEqual(['2026-12-14']);
  expect(plan({ holidays: [holiday()] }).map((r) => r.date)).toEqual(['2026-12-07']);
});

it('does not wait for a last class that was cancelled', () => {
  const slots = [slot(), slot({ id: 2, startMin: 840, endMin: 900 })];
  const records = [record({ slotId: 2, startMin: 840, endMin: 900, status: 'cancelled' })];
  expect(plan({ slots, records })[0]?.at).toEqual(new Date(2026, 11, 7, 10, 15));
});

it('stays on the same day after a late class', () => {
  const [first] = plan({ slots: [slot({ startMin: 1380, endMin: 1439 })] });
  expect(first).toMatchObject({ date: d('2026-12-07'), at: new Date(2026, 11, 7, 23, 59) });
});
