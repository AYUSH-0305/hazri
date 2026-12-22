import type { Counts } from './attendance';
import { addDays, datesFrom, weekdayOf, type LocalDate } from './dates';
import type { AppData, ClassRecord, Slot, Status, Subject } from './types';

/** One class on one date, whether it comes from the timetable or from a saved record. */
export interface ClassOccurrence {
  readonly key: string;
  readonly subject: Subject;
  readonly date: LocalDate;
  readonly slotId: number | null;
  /** null until a timetable class is marked. */
  readonly recordId: number | null;
  readonly startMin: number;
  readonly endMin: number;
  readonly weight: number;
  readonly status: Status | null;
}

/** AppData with lookups, so walking a whole semester doesn't rescan every record each day. */
export interface Register {
  readonly data: AppData;
  readonly subjects: ReadonlyMap<number, Subject>;
  readonly recordsByDate: ReadonlyMap<LocalDate, readonly ClassRecord[]>;
}

export function openRegister(data: AppData): Register {
  const recordsByDate = new Map<LocalDate, ClassRecord[]>();
  for (const record of data.records) {
    const sameDay = recordsByDate.get(record.date);
    if (sameDay) sameDay.push(record);
    else recordsByDate.set(record.date, [record]);
  }
  return {
    data,
    subjects: new Map(data.subjects.map((subject) => [subject.id, subject])),
    recordsByDate,
  };
}

export function holidayOn(data: AppData, date: LocalDate) {
  return data.holidays.find((holiday) => holiday.startDate <= date && date <= holiday.endDate);
}

function timetableRuns(data: AppData, date: LocalDate): boolean {
  const { semesterStart, semesterEnd } = data.settings;
  if (semesterStart !== null && date < semesterStart) return false;
  if (semesterEnd !== null && date > semesterEnd) return false;
  return holidayOn(data, date) === undefined;
}

function fromRecord(record: ClassRecord, subject: Subject): ClassOccurrence {
  return {
    key: record.slotId === null ? `record-${record.id}` : `slot-${record.slotId}-${record.date}`,
    subject,
    date: record.date,
    slotId: record.slotId,
    recordId: record.id,
    startMin: record.startMin,
    endMin: record.endMin,
    weight: record.weight,
    status: record.status,
  };
}

function fromSlot(slot: Slot, subject: Subject, date: LocalDate): ClassOccurrence {
  return {
    key: `slot-${slot.id}-${date}`,
    subject,
    date,
    slotId: slot.id,
    recordId: null,
    startMin: slot.startMin,
    endMin: slot.endMin,
    weight: slot.weight,
    status: null,
  };
}

/**
 * Every class on a date, in time order. Saved records always appear, even on a day that later became
 * a holiday, because a class the student marked did happen.
 */
export function classesOn(register: Register, date: LocalDate): ClassOccurrence[] {
  const { data, subjects } = register;
  const records = register.recordsByDate.get(date) ?? [];
  const classes: ClassOccurrence[] = [];

  for (const record of records) {
    const subject = subjects.get(record.subjectId);
    if (subject && date >= subject.countFrom) classes.push(fromRecord(record, subject));
  }

  if (timetableRuns(data, date)) {
    const weekday = weekdayOf(date);
    const recorded = new Set(records.map((record) => record.slotId));
    for (const slot of data.slots) {
      if (slot.weekday !== weekday || recorded.has(slot.id)) continue;
      const subject = subjects.get(slot.subjectId);
      if (subject && date >= subject.countFrom) classes.push(fromSlot(slot, subject, date));
    }
  }

  return classes.sort(
    (a, b) => a.startMin - b.startMin || a.subject.name.localeCompare(b.subject.name),
  );
}

export function targetOf(data: AppData, subject: Subject): number {
  return subject.target ?? data.settings.defaultTarget;
}

/** Opening counts plus every marked class. Cancelled and unmarked classes count for nothing. */
export function countsOf(data: AppData, subject: Subject): Counts {
  let attended = subject.openingAttended;
  let held = subject.openingHeld;
  for (const record of data.records) {
    if (record.subjectId !== subject.id || record.date < subject.countFrom) continue;
    if (record.status === 'present') attended += record.weight;
    if (record.status === 'present' || record.status === 'absent') held += record.weight;
  }
  return { attended, held };
}

/** Units still to come by the end of the semester, or null if no end date is set. */
export function unitsLeft(register: Register, subject: Subject, today: LocalDate): number | null {
  const end = register.data.settings.semesterEnd;
  if (end === null) return null;
  let units = 0;
  for (const date of datesFrom(today, end)) {
    for (const item of classesOn(register, date)) {
      if (item.subject.id === subject.id && item.status === null) units += item.weight;
    }
  }
  return units;
}

const CATCH_UP_DAYS = 60;

/** Unmarked classes before today, looking back at most 60 days. */
export function unmarkedBefore(
  register: Register,
  today: LocalDate,
): { count: number; earliest: LocalDate } | null {
  let count = 0;
  let earliest: LocalDate | null = null;
  for (const date of datesFrom(addDays(today, -CATCH_UP_DAYS), addDays(today, -1))) {
    const unmarked = classesOn(register, date).filter((item) => item.status === null).length;
    if (unmarked > 0) earliest ??= date;
    count += unmarked;
  }
  return earliest === null ? null : { count, earliest };
}
