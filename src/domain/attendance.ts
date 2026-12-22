/**
 * Attendance maths. Everything is a whole number, compared by cross-multiplying, so a student on
 * exactly 75% is never pushed below it by a rounding error.
 *
 * Counts are in class units: a lab with weight 2 adds 2 to `held`.
 */

export interface Counts {
  readonly attended: number;
  readonly held: number;
}

export type Verdict =
  | { readonly kind: 'no-classes' }
  | { readonly kind: 'can-miss'; readonly units: number }
  | { readonly kind: 'must-attend'; readonly units: number }
  /** Any class has been missed and the target is 100%. */
  | { readonly kind: 'unreachable' };

export const MIN_TARGET = 1;
export const MAX_TARGET = 100;

function assertCount(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a whole number, zero or more. Got ${value}.`);
  }
}

function assertValid(counts: Counts, target: number): void {
  assertCount(counts.attended, 'attended');
  assertCount(counts.held, 'held');
  if (counts.attended > counts.held) {
    throw new RangeError(`attended (${counts.attended}) is more than held (${counts.held}).`);
  }
  if (!Number.isInteger(target) || target < MIN_TARGET || target > MAX_TARGET) {
    throw new RangeError(`target must be a whole number from 1 to 100. Got ${target}.`);
  }
}

/** Division for non-negative integers that never leaves the integers. */
function divideDown(numerator: number, denominator: number): number {
  return (numerator - (numerator % denominator)) / denominator;
}

function divideUp(numerator: number, denominator: number): number {
  return divideDown(numerator + denominator - 1, denominator);
}

export function addPresent(counts: Counts, units: number): Counts {
  return { attended: counts.attended + units, held: counts.held + units };
}

export function addAbsent(counts: Counts, units: number): Counts {
  return { attended: counts.attended, held: counts.held + units };
}

/** With no classes held there is nothing to be below, so the target counts as met. */
export function meetsTarget(counts: Counts, target: number): boolean {
  assertValid(counts, target);
  return counts.attended * 100 >= target * counts.held;
}

/** How many units can be missed, or must be attended in a row, to stay at or get back to target. */
export function verdict(counts: Counts, target: number): Verdict {
  assertValid(counts, target);
  if (counts.held === 0) return { kind: 'no-classes' };

  const surplus = counts.attended * 100 - target * counts.held;
  if (surplus >= 0) return { kind: 'can-miss', units: divideDown(surplus, target) };
  if (target === MAX_TARGET) return { kind: 'unreachable' };
  return { kind: 'must-attend', units: divideUp(-surplus, MAX_TARGET - target) };
}

/**
 * The same verdict counted in sittings of `weight` units each. Missing part of a lab isn't possible,
 * so spare units round down and needed units round up.
 */
export function verdictInSittings(counts: Counts, target: number, weight: number): Verdict {
  if (!Number.isInteger(weight) || weight < 1) {
    throw new RangeError(`weight must be a whole number, 1 or more. Got ${weight}.`);
  }
  const result = verdict(counts, target);
  if (result.kind === 'can-miss') {
    return { kind: 'can-miss', units: divideDown(result.units, weight) };
  }
  if (result.kind === 'must-attend') {
    return { kind: 'must-attend', units: divideUp(result.units, weight) };
  }
  return result;
}

/**
 * Percentage to one decimal place, cut rather than rounded. 74.96% must not be shown as 75.0% to
 * someone who needs 75. Returns null when no classes have been held.
 */
export function formatPercent(counts: Counts): string | null {
  assertValid(counts, MAX_TARGET);
  if (counts.held === 0) return null;
  const tenths = divideDown(counts.attended * 1000, counts.held);
  const whole = divideDown(tenths, 10);
  const decimal = tenths % 10;
  return decimal === 0 ? `${whole}%` : `${whole}.${decimal}%`;
}
