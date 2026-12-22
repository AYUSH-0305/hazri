import type { LocalDate } from './dates';

export type Status = 'present' | 'absent' | 'cancelled';

/** ISO weekday: 1 is Monday, 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Subject {
  readonly id: number;
  readonly name: string;
  /** null means the default target from settings. */
  readonly target: number | null;
  readonly openingHeld: number;
  readonly openingAttended: number;
  /** Opening counts cover everything before this date. Classes are tracked from it onwards. */
  readonly countFrom: LocalDate;
}

export interface Slot {
  readonly id: number;
  readonly subjectId: number;
  readonly weekday: Weekday;
  readonly startMin: number;
  readonly endMin: number;
  readonly weight: number;
}

export interface ClassRecord {
  readonly id: number;
  readonly subjectId: number;
  readonly date: LocalDate;
  /** null for an extra class, or when its timetable slot was removed later. */
  readonly slotId: number | null;
  readonly startMin: number;
  readonly endMin: number;
  readonly weight: number;
  /** null only for an extra class that hasn't been marked. */
  readonly status: Status | null;
}

export interface Holiday {
  readonly id: number;
  readonly name: string;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
}

export interface Settings {
  readonly defaultTarget: number;
  readonly semesterStart: LocalDate | null;
  readonly semesterEnd: LocalDate | null;
  readonly reminderOn: boolean;
  readonly reminderDelayMin: number;
}

export interface AppData {
  readonly settings: Settings;
  readonly subjects: readonly Subject[];
  readonly slots: readonly Slot[];
  readonly records: readonly ClassRecord[];
  readonly holidays: readonly Holiday[];
}
