import type { Db } from './db';

/**
 * Migration N takes the database from version N-1 to N. Never edit one that has been released: add
 * another. The version is kept in SQLite's own `user_version`.
 */
export const MIGRATIONS: readonly string[] = [
  // 1. Subjects, timetable and marks.
  `
  CREATE TABLE settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    default_target INTEGER NOT NULL DEFAULT 75 CHECK (default_target BETWEEN 1 AND 100)
  );
  INSERT INTO settings (id) VALUES (1);

  CREATE TABLE subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    target INTEGER CHECK (target BETWEEN 1 AND 100),
    created_on TEXT NOT NULL
  );

  CREATE TABLE slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
    weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    start_min INTEGER NOT NULL,
    end_min INTEGER NOT NULL,
    CHECK (0 <= start_min AND start_min < end_min AND end_min < 1440)
  );

  CREATE TABLE records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
    slot_id INTEGER NOT NULL REFERENCES slots (id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'cancelled')),
    UNIQUE (slot_id, date)
  );
  `,

  // 2. Weights, extra classes, starting counts, semester and holidays. Records now copy the time and
  // weight they were marked with and outlive their slot, so timetable edits can't erase history.
  `
  ALTER TABLE settings ADD COLUMN semester_start TEXT;
  ALTER TABLE settings ADD COLUMN semester_end TEXT;

  ALTER TABLE subjects RENAME COLUMN created_on TO count_from;
  ALTER TABLE subjects ADD COLUMN opening_held INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE subjects ADD COLUMN opening_attended INTEGER NOT NULL DEFAULT 0
    CHECK (0 <= opening_attended AND opening_attended <= opening_held);
  UPDATE subjects SET count_from = MIN(
    count_from,
    COALESCE((SELECT MIN(date) FROM records WHERE subject_id = subjects.id), count_from)
  );

  ALTER TABLE slots ADD COLUMN weight INTEGER NOT NULL DEFAULT 1 CHECK (weight BETWEEN 1 AND 10);

  CREATE TABLE records_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
    slot_id INTEGER REFERENCES slots (id) ON DELETE SET NULL,
    date TEXT NOT NULL,
    start_min INTEGER NOT NULL,
    end_min INTEGER NOT NULL,
    weight INTEGER NOT NULL CHECK (weight BETWEEN 1 AND 10),
    status TEXT CHECK (status IN ('present', 'absent', 'cancelled')),
    UNIQUE (slot_id, date),
    CHECK (0 <= start_min AND start_min < end_min AND end_min < 1440),
    CHECK (slot_id IS NULL OR status IS NOT NULL)
  );
  INSERT INTO records_new (id, subject_id, slot_id, date, start_min, end_min, weight, status)
    SELECT r.id, r.subject_id, r.slot_id, r.date, s.start_min, s.end_min, 1, r.status
    FROM records r JOIN slots s ON s.id = r.slot_id;
  DROP TABLE records;
  ALTER TABLE records_new RENAME TO records;
  CREATE INDEX records_by_subject ON records (subject_id);

  CREATE TABLE holidays (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    CHECK (start_date <= end_date)
  );
  `,

  // 3. Reminder after the last class.
  `
  ALTER TABLE settings ADD COLUMN reminder_on INTEGER NOT NULL DEFAULT 0
    CHECK (reminder_on IN (0, 1));
  ALTER TABLE settings ADD COLUMN reminder_delay_min INTEGER NOT NULL DEFAULT 15
    CHECK (reminder_delay_min BETWEEN 0 AND 240);
  `,
];

export class NewerDatabaseError extends Error {
  constructor(found: number) {
    super(`Database version ${found} is newer than this app supports (${MIGRATIONS.length}).`);
    this.name = 'NewerDatabaseError';
  }
}

/** Brings a database of any earlier version up to date. Each step is all or nothing. */
export async function migrate(db: Db, to: number = MIGRATIONS.length): Promise<void> {
  // This can't be changed inside a transaction, so it is set first.
  await db.exec('PRAGMA foreign_keys = ON');
  const [row] = await db.all<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current > MIGRATIONS.length) throw new NewerDatabaseError(current);

  for (let version = current; version < to; version++) {
    const sql = MIGRATIONS[version];
    if (sql === undefined) throw new RangeError(`There is no migration ${version + 1}.`);
    await db.transaction(async () => {
      await db.exec(sql);
      await db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
