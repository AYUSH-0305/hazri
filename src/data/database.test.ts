import { classesOn, countsOf, openRegister } from '@/domain/schedule';
import { appData, d, defaultSettings, holiday, record, slot, subject } from '@/testing/factories';
import { openTestDb } from '@/testing/node-db';

import type { Db } from './db';
import { migrate, MIGRATIONS, NewerDatabaseError } from './migrations';
import * as repo from './repository';

const monday = d('2026-12-07');

async function freshDb(): Promise<Db> {
  const db = openTestDb();
  await migrate(db);
  return db;
}

const versionOf = async (db: Db) =>
  (await db.all<{ user_version: number }>('PRAGMA user_version'))[0]?.user_version;

const draft: repo.SubjectDraft = {
  id: null,
  name: 'Operating Systems',
  target: null,
  openingHeld: 0,
  openingAttended: 0,
  countFrom: d('2026-12-01'),
  slots: [{ id: null, weekday: 1, startMin: 540, endMin: 600, weight: 2 }],
};

describe('migrations', () => {
  it('create a usable empty database, and are safe to run again', async () => {
    const db = await freshDb();
    await migrate(db);
    expect(await versionOf(db)).toBe(MIGRATIONS.length);
    expect(await repo.loadAll(db)).toEqual(appData({ subjects: [], slots: [] }));
  });

  it('carry version 1 data all the way forward', async () => {
    const db = openTestDb();
    await migrate(db, 1);
    await db.exec(`
      UPDATE settings SET default_target = 80;
      INSERT INTO subjects VALUES (1, 'Maths', 85, '2026-08-10'), (2, 'Physics', NULL, '2026-08-10');
      INSERT INTO slots VALUES (1, 1, 1, 540, 600), (2, 2, 2, 600, 660);
      INSERT INTO records VALUES (1, 1, 1, '2026-08-03', 'present'), (2, 1, 1, '2026-08-17', 'absent');
    `);

    await migrate(db);
    const data = await repo.loadAll(db);
    expect(data.settings).toEqual({ ...defaultSettings, defaultTarget: 80 });
    expect(data.subjects).toMatchObject([
      // A mark from before the subject was created must still count.
      { id: 1, name: 'Maths', target: 85, countFrom: '2026-08-03', openingHeld: 0 },
      { id: 2, name: 'Physics', target: null, countFrom: '2026-08-10' },
    ]);
    expect(data.records).toMatchObject([
      { id: 1, slotId: 1, startMin: 540, endMin: 600, weight: 1, status: 'present' },
      { id: 2, status: 'absent' },
    ]);
    expect(data.subjects[0] && countsOf(data, data.subjects[0])).toEqual({ attended: 1, held: 2 });
  });

  it('carry version 2 data forward', async () => {
    const db = openTestDb();
    await migrate(db, 2);
    await db.exec(`
      INSERT INTO subjects (id, name, count_from, opening_held, opening_attended)
        VALUES (1, 'Maths', '2026-08-10', 10, 9);
      INSERT INTO holidays VALUES (1, 'Diwali', '2026-11-08', '2026-11-10');
    `);
    await migrate(db);
    const data = await repo.loadAll(db);
    expect(data.subjects[0]).toMatchObject({ openingHeld: 10, openingAttended: 9 });
    expect(data.holidays).toHaveLength(1);
    expect(data.settings.reminderOn).toBe(false);
  });

  it('leave the old version untouched when a step fails', async () => {
    const db = openTestDb();
    await migrate(db, 1);
    await db.exec('CREATE TABLE holidays (id INTEGER)');
    await expect(migrate(db)).rejects.toThrow('already exists');
    expect(await versionOf(db)).toBe(1);
    expect(await db.all('SELECT created_on FROM subjects')).toEqual([]);
  });

  it('refuse a database from a newer app', async () => {
    const db = await freshDb();
    await db.exec(`PRAGMA user_version = ${MIGRATIONS.length + 1}`);
    await expect(migrate(db)).rejects.toThrow(NewerDatabaseError);
  });
});

describe('marking', () => {
  async function dbWithClass() {
    const db = await freshDb();
    await repo.saveSubject(db, draft);
    const register = async () => openRegister(await repo.loadAll(db));
    const mondayClass = async () => {
      const [item] = classesOn(await register(), monday);
      if (!item) throw new Error('expected a class');
      return item;
    };
    return { db, mondayClass };
  }

  it('marks, changes and clears a timetable class', async () => {
    const { db, mondayClass } = await dbWithClass();
    const item = await mondayClass();
    await repo.setMark(db, item, 'present');
    await repo.setMark(db, item, 'absent');
    expect(await mondayClass()).toMatchObject({ status: 'absent', weight: 2 });
    expect((await repo.loadAll(db)).records).toHaveLength(1);
    await repo.setMark(db, item, null);
    expect((await repo.loadAll(db)).records).toEqual([]);
  });

  it('keeps history when the timetable changes', async () => {
    const { db, mondayClass } = await dbWithClass();
    await repo.setMark(db, await mondayClass(), 'present');
    const { subjects } = await repo.loadAll(db);
    await repo.saveSubject(db, { ...draft, ...subjects[0], slots: [] });
    const { slots, records } = await repo.loadAll(db);
    expect(slots).toEqual([]);
    expect(records).toMatchObject([{ slotId: null, status: 'present', weight: 2, startMin: 540 }]);
  });

  it('edits a slot in place, so old marks stay linked', async () => {
    const { db, mondayClass } = await dbWithClass();
    await repo.setMark(db, await mondayClass(), 'present');
    const { subjects, slots } = await repo.loadAll(db);
    const moved = slots.map((s) => ({ ...s, startMin: 600, endMin: 660 }));
    await repo.saveSubject(db, { ...draft, ...subjects[0], slots: moved });
    const after = await repo.loadAll(db);
    expect(after.slots).toMatchObject([{ id: slots[0]?.id, startMin: 600 }]);
    expect(after.records).toMatchObject([{ slotId: slots[0]?.id, startMin: 540 }]);
  });

  it('adds, marks and deletes an extra class, but never deletes a timetable mark that way', async () => {
    const { db, mondayClass } = await dbWithClass();
    await repo.setMark(db, await mondayClass(), 'present');
    const { startMin, endMin } = { startMin: 900, endMin: 960 };
    await repo.addExtraClass(db, {
      subjectId: 1,
      date: monday,
      startMin,
      endMin,
      weight: 1,
      status: null,
    });
    const extra = classesOn(openRegister(await repo.loadAll(db)), monday)[1];
    if (!extra) throw new Error('expected the extra class');
    await repo.setMark(db, extra, 'absent');
    expect((await repo.loadAll(db)).records.map((r) => r.status)).toEqual(['present', 'absent']);
    await repo.deleteExtraClass(db, extra.recordId ?? 0);
    await repo.deleteExtraClass(db, 1);
    expect((await repo.loadAll(db)).records).toHaveLength(1);
  });

  it('removes everything belonging to a deleted subject', async () => {
    const { db, mondayClass } = await dbWithClass();
    await repo.setMark(db, await mondayClass(), 'present');
    await repo.deleteSubject(db, 1);
    expect(await repo.loadAll(db)).toMatchObject({ subjects: [], slots: [], records: [] });
  });
});

it('saves nothing when part of a subject is invalid', async () => {
  const db = await freshDb();
  const bad = {
    ...draft,
    slots: [{ id: null, weekday: 1 as const, startMin: 600, endMin: 540, weight: 1 }],
  };
  await expect(repo.saveSubject(db, bad)).rejects.toThrow('CHECK');
  expect((await repo.loadAll(db)).subjects).toEqual([]);
});

it('saves settings and holidays', async () => {
  const db = await freshDb();
  const settings = { ...defaultSettings, semesterEnd: d('2027-04-30'), reminderOn: true };
  await repo.saveSettings(db, settings);
  await repo.addHoliday(db, holiday());
  expect(await repo.loadAll(db)).toMatchObject({ settings, holidays: [holiday()] });
  await repo.deleteHoliday(db, 1);
  expect((await repo.loadAll(db)).holidays).toEqual([]);
});

describe('replaceAll', () => {
  const incoming = appData({
    subjects: [subject({ id: 7, name: 'Chemistry' })],
    slots: [slot({ id: 3, subjectId: 7 })],
    records: [record({ id: 9, subjectId: 7, slotId: 3 })],
    holidays: [holiday()],
  });

  it('swaps in the backup exactly', async () => {
    const db = await freshDb();
    await repo.saveSubject(db, draft);
    await repo.replaceAll(db, incoming);
    expect(await repo.loadAll(db)).toEqual(incoming);
  });

  it('keeps the old data if any row is refused', async () => {
    const db = await freshDb();
    await repo.saveSubject(db, draft);
    const before = await repo.loadAll(db);
    const broken = { ...incoming, records: [record({ subjectId: 99, slotId: 3 })] };
    await expect(repo.replaceAll(db, broken)).rejects.toThrow('FOREIGN KEY');
    expect(await repo.loadAll(db)).toEqual(before);
  });
});
