import type { LocalDate } from '@/domain/dates';
import type { ClassOccurrence } from '@/domain/schedule';
import type {
  AppData,
  ClassRecord,
  Holiday,
  Settings,
  Slot,
  Status,
  Subject,
} from '@/domain/types';

import type { Db } from './db';

/** A slot being edited. New ones have no id yet. */
export type SlotDraft = Omit<Slot, 'id' | 'subjectId'> & { readonly id: number | null };
export type SubjectDraft = Omit<Subject, 'id'> & {
  readonly id: number | null;
  readonly slots: readonly SlotDraft[];
};
export type ExtraClassDraft = Pick<
  ClassRecord,
  'subjectId' | 'date' | 'startMin' | 'endMin' | 'weight' | 'status'
>;

type SettingsRow = Omit<Settings, 'reminderOn'> & { reminderOn: number };

export async function loadAll(db: Db): Promise<AppData> {
  const [settings] = await db.all<SettingsRow>(
    `SELECT default_target AS defaultTarget, semester_start AS semesterStart,
       semester_end AS semesterEnd, reminder_on AS reminderOn,
       reminder_delay_min AS reminderDelayMin
     FROM settings`,
  );
  if (!settings) throw new Error('The settings row is missing.');
  return {
    settings: { ...settings, reminderOn: settings.reminderOn === 1 },
    subjects: await db.all<Subject>(
      `SELECT id, name, target, opening_held AS openingHeld, opening_attended AS openingAttended,
         count_from AS countFrom
       FROM subjects ORDER BY name COLLATE NOCASE, id`,
    ),
    slots: await db.all<Slot>(
      `SELECT id, subject_id AS subjectId, weekday, start_min AS startMin, end_min AS endMin, weight
       FROM slots ORDER BY weekday, start_min, id`,
    ),
    records: await db.all<ClassRecord>(
      `SELECT id, subject_id AS subjectId, date, slot_id AS slotId, start_min AS startMin,
         end_min AS endMin, weight, status
       FROM records ORDER BY date, start_min, id`,
    ),
    holidays: await db.all<Holiday>(
      `SELECT id, name, start_date AS startDate, end_date AS endDate
       FROM holidays ORDER BY start_date, id`,
    ),
  };
}

export async function saveSubject(db: Db, draft: SubjectDraft): Promise<void> {
  await db.transaction(async () => {
    const fields = [
      draft.name,
      draft.target,
      draft.openingHeld,
      draft.openingAttended,
      draft.countFrom,
    ];
    let subjectId = draft.id;
    if (subjectId === null) {
      const added = await db.run(
        `INSERT INTO subjects (name, target, opening_held, opening_attended, count_from)
         VALUES (?, ?, ?, ?, ?)`,
        fields,
      );
      subjectId = added.lastInsertRowId;
    } else {
      await db.run(
        `UPDATE subjects SET name = ?, target = ?, opening_held = ?, opening_attended = ?,
           count_from = ? WHERE id = ?`,
        [...fields, subjectId],
      );
    }

    const kept = draft.slots.flatMap((slot) => (slot.id === null ? [] : [slot.id]));
    await db.run(
      `DELETE FROM slots WHERE subject_id = ? AND id NOT IN (${kept.map(() => '?').join(', ')})`,
      [subjectId, ...kept],
    );
    for (const slot of draft.slots) {
      const values = [slot.weekday, slot.startMin, slot.endMin, slot.weight];
      if (slot.id === null) {
        await db.run(
          `INSERT INTO slots (weekday, start_min, end_min, weight, subject_id)
           VALUES (?, ?, ?, ?, ?)`,
          [...values, subjectId],
        );
      } else {
        await db.run(
          `UPDATE slots SET weekday = ?, start_min = ?, end_min = ?, weight = ?
           WHERE id = ? AND subject_id = ?`,
          [...values, slot.id, subjectId],
        );
      }
    }
  });
}

export async function deleteSubject(db: Db, id: number): Promise<void> {
  await db.run('DELETE FROM subjects WHERE id = ?', [id]);
}

/** Marks a class, or clears its mark when `status` is null. Safe to repeat. */
export async function setMark(db: Db, item: ClassOccurrence, status: Status | null): Promise<void> {
  if (item.slotId === null) {
    await db.run('UPDATE records SET status = ? WHERE id = ?', [status, item.recordId]);
  } else if (status === null) {
    await db.run('DELETE FROM records WHERE slot_id = ? AND date = ?', [item.slotId, item.date]);
  } else {
    await db.run(
      `INSERT INTO records (subject_id, slot_id, date, start_min, end_min, weight, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (slot_id, date) DO UPDATE SET status = excluded.status`,
      [item.subject.id, item.slotId, item.date, item.startMin, item.endMin, item.weight, status],
    );
  }
}

export async function addExtraClass(db: Db, draft: ExtraClassDraft): Promise<void> {
  await db.run(
    `INSERT INTO records (subject_id, slot_id, date, start_min, end_min, weight, status)
     VALUES (?, NULL, ?, ?, ?, ?, ?)`,
    [draft.subjectId, draft.date, draft.startMin, draft.endMin, draft.weight, draft.status],
  );
}

export async function deleteExtraClass(db: Db, recordId: number): Promise<void> {
  await db.run('DELETE FROM records WHERE id = ? AND slot_id IS NULL', [recordId]);
}

export async function addHoliday(
  db: Db,
  holiday: { name: string; startDate: LocalDate; endDate: LocalDate },
): Promise<void> {
  await db.run('INSERT INTO holidays (name, start_date, end_date) VALUES (?, ?, ?)', [
    holiday.name,
    holiday.startDate,
    holiday.endDate,
  ]);
}

export async function deleteHoliday(db: Db, id: number): Promise<void> {
  await db.run('DELETE FROM holidays WHERE id = ?', [id]);
}

export async function saveSettings(db: Db, settings: Settings): Promise<void> {
  await db.run(
    `UPDATE settings SET default_target = ?, semester_start = ?, semester_end = ?, reminder_on = ?,
       reminder_delay_min = ?`,
    [
      settings.defaultTarget,
      settings.semesterStart,
      settings.semesterEnd,
      settings.reminderOn ? 1 : 0,
      settings.reminderDelayMin,
    ],
  );
}

/** Swaps in a validated backup. If any row is refused, the old data is still there. */
export async function replaceAll(db: Db, data: AppData): Promise<void> {
  await db.transaction(async () => {
    await db.exec('DELETE FROM records; DELETE FROM slots; DELETE FROM subjects');
    await db.exec('DELETE FROM holidays');
    await saveSettings(db, data.settings);
    for (const s of data.subjects) {
      await db.run(
        `INSERT INTO subjects (id, name, target, opening_held, opening_attended, count_from)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [s.id, s.name, s.target, s.openingHeld, s.openingAttended, s.countFrom],
      );
    }
    for (const s of data.slots) {
      await db.run(
        `INSERT INTO slots (id, subject_id, weekday, start_min, end_min, weight)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [s.id, s.subjectId, s.weekday, s.startMin, s.endMin, s.weight],
      );
    }
    for (const r of data.records) {
      await db.run(
        `INSERT INTO records
           (id, subject_id, slot_id, date, start_min, end_min, weight, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [r.id, r.subjectId, r.slotId, r.date, r.startMin, r.endMin, r.weight, r.status],
      );
    }
    for (const h of data.holidays) {
      await db.run('INSERT INTO holidays (id, name, start_date, end_date) VALUES (?, ?, ?, ?)', [
        h.id,
        h.name,
        h.startDate,
        h.endDate,
      ]);
    }
  });
}
