// Writes a database with a realistic half-finished semester, for screenshots.
//   node scripts/make-demo-db.mts out.db 2026-12-23
import { DatabaseSync } from 'node:sqlite';

import type { Db } from '../src/data/db.ts';
import { migrate } from '../src/data/migrations.ts';
import { replaceAll } from '../src/data/repository.ts';
import { addDays, datesFrom, isLocalDate, weekdayOf } from '../src/domain/dates.ts';
import type { AppData, ClassRecord, Slot, Status, Subject } from '../src/domain/types.ts';

const [file, today] = process.argv.slice(2);
if (!file || !today || !isLocalDate(today)) {
  throw new Error('Usage: node scripts/make-demo-db.mts <file> <YYYY-MM-DD>');
}

const raw = new DatabaseSync(file);
const db: Db = {
  exec: async (sql) => raw.exec(sql),
  run: async (sql, params = []) => ({
    lastInsertRowId: Number(raw.prepare(sql).run(...params).lastInsertRowid),
  }),
  all: async <Row,>(sql: string) => raw.prepare(sql).all() as Row[],
  transaction: async (work) => {
    raw.exec('BEGIN');
    await work();
    raw.exec('COMMIT');
  },
};

const start = addDays(today, -28);
/** Name, marks held and attended before `start`, and how often a class was missed since then. */
const demo: [string, number, number, number][] = [
  ['Operating Systems', 20, 17, 6],
  ['Database Management Systems', 20, 12, 3],
  ['Discrete Mathematics', 18, 14, 5],
  ['Computer Networks Lab', 16, 14, 8],
  ['Environmental Studies', 10, 8, 4],
];
const subjects = demo.map(([name, openingHeld, openingAttended], index): Subject => ({
  id: index + 1,
  name,
  target: null,
  openingHeld,
  openingAttended,
  countFrom: start,
}));

const at = (id: number, subjectId: number, weekday: Slot['weekday'], hour: number, weight = 1) => ({
  id,
  subjectId,
  weekday,
  startMin: hour * 60,
  endMin: (hour + weight) * 60,
  weight,
});
const slots: Slot[] = [
  at(1, 1, 1, 9),
  at(2, 2, 1, 11),
  at(3, 3, 2, 9),
  at(4, 4, 2, 14, 2),
  at(5, 1, 3, 9),
  at(6, 2, 3, 10),
  at(7, 3, 3, 12),
  at(8, 4, 3, 14, 2),
  at(9, 5, 4, 10),
  at(10, 2, 4, 11),
  at(11, 1, 5, 9),
  at(12, 3, 5, 10),
];

const records: ClassRecord[] = [];
const seen = new Map<number, number>();
for (const date of datesFrom(start, addDays(today, -1))) {
  for (const slot of slots.filter((item) => item.weekday === weekdayOf(date))) {
    const count = (seen.get(slot.subjectId) ?? 0) + 1;
    seen.set(slot.subjectId, count);
    const every = demo[slot.subjectId - 1]?.[3] ?? 1;
    const status: Status =
      count % every === 0 ? 'absent' : count % 7 === 0 ? 'cancelled' : 'present';
    const { startMin, endMin, weight, subjectId } = slot;
    records.push({
      id: records.length + 1,
      subjectId,
      date,
      slotId: slot.id,
      startMin,
      endMin,
      weight,
      status,
    });
  }
}

const data: AppData = {
  settings: {
    defaultTarget: 75,
    semesterStart: start,
    semesterEnd: addDays(today, 60),
    reminderOn: false,
    reminderDelayMin: 15,
  },
  subjects,
  slots,
  records,
  holidays: [
    { id: 1, name: 'Christmas', startDate: addDays(today, 2), endDate: addDays(today, 2) },
    { id: 2, name: 'Pongal break', startDate: addDays(today, 22), endDate: addDays(today, 24) },
  ],
};

await migrate(db);
await replaceAll(db, data);
raw.close();
