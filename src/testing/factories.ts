import type { LocalDate } from '@/domain/dates';
import type { AppData, ClassRecord, Holiday, Settings, Slot, Subject } from '@/domain/types';

/** Shorthand for tests. Wrong dates would fail the assertions, so it doesn't validate. */
export const d = (text: string) => text as LocalDate;

export const defaultSettings: Settings = {
  defaultTarget: 75,
  semesterStart: null,
  semesterEnd: null,
  reminderOn: false,
  reminderDelayMin: 15,
};

export function subject(over: Partial<Subject> = {}): Subject {
  return {
    id: 1,
    name: 'Operating Systems',
    target: null,
    openingHeld: 0,
    openingAttended: 0,
    countFrom: d('2026-12-01'),
    ...over,
  };
}

/** Mondays, 9 to 10 am. */
export function slot(over: Partial<Slot> = {}): Slot {
  return { id: 1, subjectId: 1, weekday: 1, startMin: 540, endMin: 600, weight: 1, ...over };
}

/** Monday 7 December 2026. */
export function record(over: Partial<ClassRecord> = {}): ClassRecord {
  return {
    id: 1,
    subjectId: 1,
    date: d('2026-12-07'),
    slotId: 1,
    startMin: 540,
    endMin: 600,
    weight: 1,
    status: 'present',
    ...over,
  };
}

export function holiday(over: Partial<Holiday> = {}): Holiday {
  return {
    id: 1,
    name: 'Winter break',
    startDate: d('2026-12-14'),
    endDate: d('2026-12-20'),
    ...over,
  };
}

export function appData(over: Partial<AppData> = {}): AppData {
  return {
    settings: defaultSettings,
    subjects: [subject()],
    slots: [slot()],
    records: [],
    holidays: [],
    ...over,
  };
}
