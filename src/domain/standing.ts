import {
  addPresent,
  formatPercent,
  meetsTarget,
  verdictInSittings,
  type Counts,
  type Verdict,
} from './attendance';
import { formatShort, type LocalDate } from './dates';
import { countsOf, targetOf, unitsLeft, type Register } from './schedule';
import type { AppData, Subject } from './types';

/** `edge` means on target with nothing to spare. */
export type Tone = 'none' | 'safe' | 'edge' | 'below';

export interface Standing {
  readonly counts: Counts;
  readonly target: number;
  readonly percent: string | null;
  readonly tone: Tone;
  readonly sentence: string;
}

/** The weight shared by all of a subject's classes, or null when they differ. */
function sharedWeight(weights: readonly number[]): number | null {
  const [first = 1] = weights;
  return weights.every((weight) => weight === first) ? first : null;
}

function mixedNote(weights: readonly number[]): string {
  const longer = [...new Set(weights.filter((weight) => weight > 1))];
  return longer.length === 1
    ? `, counting a lab as ${longer[0]}`
    : ', counting longer classes as more than one';
}

function toneOf(result: Verdict): Tone {
  switch (result.kind) {
    case 'no-classes':
      return 'none';
    case 'can-miss':
      return result.units === 0 ? 'edge' : 'safe';
    case 'must-attend':
    case 'unreachable':
      return 'below';
  }
}

function sentenceFor(result: Verdict, target: number, note: string): string {
  switch (result.kind) {
    case 'no-classes':
      return 'No classes counted yet';
    case 'can-miss':
      return result.units === 0
        ? "You can't miss the next class"
        : `You can miss ${result.units} more${note}`;
    case 'must-attend':
      return result.units === 1
        ? `Attend the next class to reach ${target}%`
        : `Attend the next ${result.units} to reach ${target}%${note}`;
    case 'unreachable':
      return `${target}% is out of reach, because a class has been missed`;
  }
}

/** Where a subject stands for the given counts. */
export function standingFor(data: AppData, subject: Subject, counts: Counts): Standing {
  const target = targetOf(data, subject);
  const weights = data.slots
    .filter((slot) => slot.subjectId === subject.id)
    .map((slot) => slot.weight);
  const weight = sharedWeight(weights);
  const result = verdictInSittings(counts, target, weight ?? 1);
  return {
    counts,
    target,
    percent: formatPercent(counts),
    tone: toneOf(result),
    sentence: sentenceFor(result, target, weight === null ? mixedNote(weights) : ''),
  };
}

export function currentStanding(data: AppData, subject: Subject): Standing {
  return standingFor(data, subject, countsOf(data, subject));
}

/** Says so when attending every class left this semester would still end below target. */
export function semesterWarning(
  register: Register,
  subject: Subject,
  counts: Counts,
  today: LocalDate,
): string | null {
  const { data } = register;
  const end = data.settings.semesterEnd;
  const left = unitsLeft(register, subject, today);
  const target = targetOf(data, subject);
  if (end === null || left === null || meetsTarget(counts, target)) return null;
  const best = addPresent(counts, left);
  if (meetsTarget(best, target)) return null;
  return `Attending every class until ${formatShort(end)} gets you to ${formatPercent(best)}, not ${target}%.`;
}
