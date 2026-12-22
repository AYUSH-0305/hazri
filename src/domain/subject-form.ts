import { MAX_TARGET, MIN_TARGET } from './attendance';
import type { LocalDate } from './dates';
import { LIMITS } from './limits';
import type { Slot, Subject } from './types';

export type FormSlot = Omit<Slot, 'id' | 'subjectId'> & { readonly id: number | null };

/** What the student has typed so far, before it is known to be valid. */
export interface SubjectForm {
  readonly name: string;
  readonly target: string;
  readonly held: string;
  readonly attended: string;
  readonly countFrom: LocalDate;
  readonly slots: readonly FormSlot[];
}

export type FormErrors = Partial<Record<'name' | 'target' | 'held' | 'attended' | 'slots', string>>;

export type SubjectFormResult =
  | { readonly ok: true; readonly value: Omit<Subject, 'id'> & { slots: readonly FormSlot[] } }
  | { readonly ok: false; readonly errors: FormErrors };

/** Digits only, so "7.5", "-3" and "1e3" are refused. Blank gives `blank`. */
export function parseWhole<T>(text: string, min: number, max: number, blank: T): number | T | null {
  const trimmed = text.trim();
  if (trimmed === '') return blank;
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : null;
}

export const TARGET_ERROR = `Enter a whole number from ${MIN_TARGET} to ${MAX_TARGET}`;

export function checkSubjectForm(form: SubjectForm): SubjectFormResult {
  const errors: FormErrors = {};
  const name = form.name.trim();
  if (name === '') errors.name = 'Enter a name';
  else if (name.length > LIMITS.nameLength) {
    errors.name = `Use ${LIMITS.nameLength} letters or fewer`;
  }

  const target = parseWhole(form.target, MIN_TARGET, MAX_TARGET, 'default' as const);
  if (target === null) errors.target = TARGET_ERROR;

  const countError = `Enter a whole number up to ${LIMITS.openingCount}`;
  const held = parseWhole(form.held, 0, LIMITS.openingCount, 0);
  const attended = parseWhole(form.attended, 0, LIMITS.openingCount, 0);
  if (held === null) errors.held = countError;
  if (attended === null) errors.attended = countError;
  else if (held !== null && attended > held)
    errors.attended = "This can't be more than classes held";

  if (form.slots.some((slot) => slot.endMin <= slot.startMin)) {
    errors.slots = 'Each class must end after it starts';
  }

  if (target === null || held === null || attended === null || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      name,
      target: target === 'default' ? null : target,
      openingHeld: held,
      openingAttended: attended,
      countFrom: form.countFrom,
      slots: form.slots,
    },
  };
}
