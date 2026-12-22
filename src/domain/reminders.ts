import { addDays, datesFrom, localDateOf, toMoment, type LocalDate } from './dates';
import { LIMITS } from './limits';
import { classesOn, type Register } from './schedule';

export interface Reminder {
  readonly date: LocalDate;
  readonly at: Date;
  readonly unmarked: number;
}

/** How far ahead to schedule. Opening the app or marking a class extends it again. */
export const REMINDER_DAYS = 14;

/** One reminder per day that still has unmarked classes, timed after that day's last class. */
export function planReminders(register: Register, now: Date): Reminder[] {
  const { settings } = register.data;
  if (!settings.reminderOn) return [];
  const today = localDateOf(now);
  const reminders: Reminder[] = [];
  for (const date of datesFrom(today, addDays(today, REMINDER_DAYS - 1))) {
    const classes = classesOn(register, date).filter((item) => item.status !== 'cancelled');
    const unmarked = classes.filter((item) => item.status === null).length;
    if (unmarked === 0) continue;
    const lastEnd = Math.max(...classes.map((item) => item.endMin));
    const at = toMoment(date, Math.min(lastEnd + settings.reminderDelayMin, LIMITS.minuteOfDay));
    if (at > now) reminders.push({ date, at, unmarked });
  }
  return reminders;
}
