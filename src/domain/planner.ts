import { addAbsent, addPresent, type Counts } from './attendance';
import { datesFrom, type LocalDate } from './dates';
import { classesOn, countsOf, type Register } from './schedule';
import { standingFor, type Standing } from './standing';
import type { Subject } from './types';

export interface SubjectPlan {
  readonly subject: Subject;
  readonly before: Standing;
  readonly after: Standing;
  /** Classes missed because of the days off. */
  readonly missed: number;
}

/**
 * Standing at the end of the last day off, assuming every other class until then is attended.
 * Subjects that lose classes come first.
 */
export function planDaysOff(
  register: Register,
  today: LocalDate,
  daysOff: ReadonlySet<LocalDate>,
): SubjectPlan[] {
  const { data } = register;
  const projected = new Map<number, { counts: Counts; missed: number }>(
    data.subjects.map((subject) => [subject.id, { counts: countsOf(data, subject), missed: 0 }]),
  );

  const lastDay = [...daysOff].sort().at(-1);
  if (lastDay !== undefined) {
    for (const date of datesFrom(today, lastDay)) {
      for (const item of classesOn(register, date)) {
        const entry = projected.get(item.subject.id);
        if (!entry || item.status !== null) continue;
        if (daysOff.has(date)) {
          entry.counts = addAbsent(entry.counts, item.weight);
          entry.missed += 1;
        } else {
          entry.counts = addPresent(entry.counts, item.weight);
        }
      }
    }
  }

  return data.subjects
    .map((subject): SubjectPlan => {
      const now = countsOf(data, subject);
      const entry = projected.get(subject.id) ?? { counts: now, missed: 0 };
      return {
        subject,
        before: standingFor(data, subject, now),
        after: standingFor(data, subject, entry.counts),
        missed: entry.missed,
      };
    })
    .sort((a, b) => Number(b.missed > 0) - Number(a.missed > 0));
}
