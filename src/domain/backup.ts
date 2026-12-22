import { z } from 'zod';

import { MAX_TARGET, MIN_TARGET } from './attendance';
import { isLocalDate } from './dates';
import { LIMITS } from './limits';
import type { AppData } from './types';

/** Raise this, and convert older files in `parseBackup`, when the shape of AppData changes. */
export const BACKUP_VERSION = 1;

/** A four-year degree marked daily is well under 1 MB. Anything larger isn't one of our files. */
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

const id = z.number().int().positive();
const name = z.string().trim().min(1).max(LIMITS.nameLength);
const localDate = z.string().refine(isLocalDate, 'is not a real date');
const minute = z.number().int().min(0).max(LIMITS.minuteOfDay);
const weight = z.number().int().min(1).max(LIMITS.weight);
const target = z.number().int().min(MIN_TARGET).max(MAX_TARGET);
const openingCount = z.number().int().min(0).max(LIMITS.openingCount);
const weekday = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);
const times = { startMin: minute, endMin: minute };

const dataSchema = z.object({
  settings: z.object({
    defaultTarget: target,
    semesterStart: localDate.nullable(),
    semesterEnd: localDate.nullable(),
    reminderOn: z.boolean(),
    reminderDelayMin: z.number().int().min(0).max(LIMITS.reminderDelayMin),
  }),
  subjects: z.array(
    z.object({
      id,
      name,
      target: target.nullable(),
      openingHeld: openingCount,
      openingAttended: openingCount,
      countFrom: localDate,
    }),
  ),
  slots: z.array(z.object({ id, subjectId: id, weekday, ...times, weight })),
  records: z.array(
    z.object({
      id,
      subjectId: id,
      date: localDate,
      slotId: id.nullable(),
      ...times,
      weight,
      status: z.enum(['present', 'absent', 'cancelled']).nullable(),
    }),
  ),
  holidays: z.array(z.object({ id, name, startDate: localDate, endDate: localDate })),
});

const envelopeSchema = z.object({ app: z.literal('hazri'), version: z.number().int().positive() });

export type BackupResult =
  | { readonly ok: true; readonly data: AppData; readonly exportedAt: string }
  | { readonly ok: false; readonly message: string };

export function createBackup(data: AppData, now: Date): string {
  return JSON.stringify(
    { app: 'hazri', version: BACKUP_VERSION, exportedAt: now.toISOString(), data },
    null,
    1,
  );
}

function hasDuplicates(values: readonly (string | number)[]): boolean {
  return new Set(values).size !== values.length;
}

/** Rules that span more than one field. Returns the first problem found. */
function findConflict(data: AppData): string | null {
  const { settings, subjects, slots, records, holidays } = data;
  const lists = { subject: subjects, 'timetable class': slots, mark: records, holiday: holidays };
  for (const [label, items] of Object.entries(lists)) {
    if (hasDuplicates(items.map((item) => item.id))) return `Two entries share one ${label} id.`;
  }
  if (
    settings.semesterStart !== null &&
    settings.semesterEnd !== null &&
    settings.semesterStart > settings.semesterEnd
  ) {
    return 'The semester ends before it starts.';
  }
  for (const subject of subjects) {
    if (subject.openingAttended > subject.openingHeld) {
      return `${subject.name} has more classes attended than held.`;
    }
  }

  const subjectIds = new Set(subjects.map((subject) => subject.id));
  const slotOwners = new Map(slots.map((slot) => [slot.id, slot.subjectId]));
  for (const slot of slots) {
    if (!subjectIds.has(slot.subjectId)) return 'A timetable class belongs to no subject.';
    if (slot.endMin <= slot.startMin) return 'A timetable class ends before it starts.';
  }
  for (const record of records) {
    if (!subjectIds.has(record.subjectId)) return `A mark on ${record.date} belongs to no subject.`;
    if (record.endMin <= record.startMin) return `A class on ${record.date} ends before it starts.`;
    if (record.slotId === null) continue;
    if (slotOwners.get(record.slotId) !== record.subjectId) {
      return `A mark on ${record.date} doesn't match the timetable.`;
    }
    if (record.status === null) return `A timetable mark on ${record.date} is empty.`;
  }
  const slotDates = records
    .filter((record) => record.slotId !== null)
    .map((record) => `${record.slotId} ${record.date}`);
  if (hasDuplicates(slotDates)) return 'One class is marked twice on the same day.';

  if (holidays.some((holiday) => holiday.startDate > holiday.endDate)) {
    return 'A holiday ends before it starts.';
  }
  return null;
}

/** Checks a whole file before anything is written. Nothing here touches the database. */
export function parseBackup(text: string): BackupResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, message: 'This file is damaged or is not a backup.' };
  }

  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) return { ok: false, message: 'This is not a Hazri backup.' };
  if (envelope.data.version > BACKUP_VERSION) {
    return { ok: false, message: 'This backup is from a newer version of Hazri. Update the app.' };
  }

  const body = z.object({ exportedAt: z.iso.datetime(), data: dataSchema }).safeParse(json);
  if (!body.success) {
    const issue = body.error.issues[0];
    return { ok: false, message: `This backup has a bad value at ${issue?.path.join('.')}.` };
  }

  // The schema has checked every date string, which TypeScript can't see through `refine`.
  const data = body.data.data as AppData;
  const conflict = findConflict(data);
  if (conflict !== null) return { ok: false, message: conflict };
  return { ok: true, data, exportedAt: body.data.exportedAt };
}
