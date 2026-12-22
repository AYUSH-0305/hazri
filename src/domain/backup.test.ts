import { appData, d, holiday, record, slot, subject } from '@/testing/factories';

import { BACKUP_VERSION, createBackup, parseBackup } from './backup';
import type { AppData } from './types';

const now = new Date(Date.UTC(2026, 11, 23, 6));
const full = appData({
  subjects: [subject(), subject({ id: 2, name: 'डेटाबेस' })],
  records: [record(), record({ id: 2, slotId: null, status: null })],
  holidays: [holiday()],
});
const messageFor = (data: AppData) => {
  const result = parseBackup(createBackup(data, now));
  return result.ok ? null : result.message;
};

it('reads back exactly what it wrote', () => {
  expect(parseBackup(createBackup(full, now))).toEqual({
    ok: true,
    data: full,
    exportedAt: '2026-12-23T06:00:00.000Z',
  });
});

it.each([
  ['', 'damaged'],
  ['{"app":"hazri"', 'damaged'],
  ['null', 'not a Hazri backup'],
  ['{"app":"other","version":1}', 'not a Hazri backup'],
  [JSON.stringify({ app: 'hazri', version: BACKUP_VERSION + 1 }), 'newer version'],
  ['{"app":"hazri","version":1}', 'bad value'],
])('refuses %j', (text, reason) => {
  const result = parseBackup(text);
  expect(result.ok ? '' : result.message).toContain(reason);
});

it.each<[string, Partial<AppData>, string]>([
  ['an impossible date', { records: [record({ date: d('2026-02-30') })] }, 'data.records.0.date'],
  ['a target over 100', { subjects: [subject({ target: 101 })] }, 'data.subjects.0.target'],
  ['a zero weight', { slots: [slot({ weight: 0 })] }, 'data.slots.0.weight'],
  ['a blank name', { subjects: [subject({ name: '  ' })] }, 'data.subjects.0.name'],
  ['attended over held', { subjects: [subject({ openingAttended: 1 })] }, 'more classes attended'],
  ['repeated ids', { subjects: [subject(), subject()] }, 'share one subject id'],
  ['a slot with no subject', { slots: [slot({ subjectId: 9 })] }, 'belongs to no subject'],
  ['a slot that ends early', { slots: [slot({ endMin: 540 })] }, 'ends before it starts'],
  ['a mark with no subject', { records: [record({ subjectId: 9 })] }, 'belongs to no subject'],
  ['a mark with no slot', { records: [record({ slotId: 9 })] }, "doesn't match the timetable"],
  ['an empty timetable mark', { records: [record({ status: null })] }, 'is empty'],
  ['a class marked twice', { records: [record(), record({ id: 2 })] }, 'marked twice'],
  ['a backwards holiday', { holidays: [holiday({ endDate: d('2026-12-01') })] }, 'holiday ends'],
  [
    'a backwards semester',
    {
      settings: {
        ...full.settings,
        semesterStart: d('2026-12-02'),
        semesterEnd: d('2026-12-01'),
      },
    },
    'semester ends',
  ],
])('refuses %s', (_, over, reason) => {
  expect(messageFor(appData(over))).toContain(reason);
});
