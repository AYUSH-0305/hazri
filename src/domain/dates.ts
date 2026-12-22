import type { Weekday } from './types';

declare const localDateBrand: unique symbol;

/**
 * A calendar date as the student sees it, written YYYY-MM-DD. It has no time or zone, so a class on
 * Tuesday stays on Tuesday. Two of them compare correctly with < and >.
 */
export type LocalDate = string & { readonly [localDateBrand]: true };

export const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAY_MS = 24 * 60 * 60 * 1000;

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

export function makeDate(year: number, month: number, day: number): LocalDate {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}` as LocalDate;
}

export function isLocalDate(value: string): value is LocalDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1970 || month < 1 || month > 12 || day < 1) return false;
  return day <= daysInMonth(year, month);
}

export function partsOf(date: LocalDate): { year: number; month: number; day: number } {
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
  return { year, month, day };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The date on the phone's own clock. */
export function localDateOf(moment: Date): LocalDate {
  return makeDate(moment.getFullYear(), moment.getMonth() + 1, moment.getDate());
}

export function minuteOfDay(moment: Date): number {
  return moment.getHours() * 60 + moment.getMinutes();
}

/** The instant at which the phone's clock shows this date and time. */
export function toMoment(date: LocalDate, minutes: number): Date {
  const { year, month, day } = partsOf(date);
  return new Date(year, month - 1, day, Math.floor(minutes / 60), minutes % 60);
}

// UTC is used only as a calendar with no daylight saving, so every day is exactly 24 hours.
function toDayNumber(date: LocalDate): number {
  const { year, month, day } = partsOf(date);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const moved = new Date((toDayNumber(date) + days) * DAY_MS);
  return makeDate(moved.getUTCFullYear(), moved.getUTCMonth() + 1, moved.getUTCDate());
}

export function weekdayOf(date: LocalDate): Weekday {
  // Day 0, 1 January 1970, was a Thursday.
  return (((toDayNumber(date) + 3) % 7) + 1) as Weekday;
}

export function* datesFrom(start: LocalDate, end: LocalDate): Generator<LocalDate> {
  for (let date = start; date <= end; date = addDays(date, 1)) yield date;
}

export interface Month {
  readonly year: number;
  readonly month: number;
}

export function monthOf(date: LocalDate): Month {
  const { year, month } = partsOf(date);
  return { year, month };
}

export function shiftMonth({ year, month }: Month, by: number): Month {
  const index = year * 12 + (month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Weeks of a month, Monday first, with null for days outside it. */
export function weeksOf({ year, month }: Month): (LocalDate | null)[][] {
  const blanks = weekdayOf(makeDate(year, month, 1)) - 1;
  const cells: (LocalDate | null)[] = Array.from({ length: blanks }, () => null);
  for (let day = 1; day <= daysInMonth(year, month); day++) cells.push(makeDate(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export function weekdayName(weekday: Weekday): string {
  return WEEKDAY_NAMES[weekday - 1] ?? '';
}

export function weekdayShort(weekday: Weekday): string {
  return weekdayName(weekday).slice(0, 3);
}

export function formatMonth({ year, month }: Month): string {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** "23 Dec" */
export function formatShort(date: LocalDate): string {
  const { month, day } = partsOf(date);
  return `${day} ${(MONTH_NAMES[month - 1] ?? '').slice(0, 3)}`;
}

/** "23 Dec 2026" */
export function formatWithYear(date: LocalDate): string {
  return `${formatShort(date)} ${partsOf(date).year}`;
}

/** "Wednesday 23 December" */
export function formatLong(date: LocalDate): string {
  const { month, day } = partsOf(date);
  return `${weekdayName(weekdayOf(date))} ${day} ${MONTH_NAMES[month - 1]}`;
}

/** "9:05 am" */
export function formatTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 === 0 ? 12 : hour % 12}:${pad(minutes % 60, 2)} ${hour < 12 ? 'am' : 'pm'}`;
}
