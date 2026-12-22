import * as fc from 'fast-check';

import {
  addAbsent,
  addPresent,
  formatPercent,
  meetsTarget,
  verdict,
  verdictInSittings,
  type Counts,
} from './attendance';

const counts = fc
  .tuple(fc.nat(5000), fc.nat(5000))
  .map(([attended, missed]): Counts => ({ attended, held: attended + missed }));
const heldCounts = counts.filter((c) => c.held > 0);
const target = fc.integer({ min: 1, max: 100 });
const weight = fc.integer({ min: 1, max: 6 });

describe('verdict, for any counts and target', () => {
  it('missing the allowed number stays at or above target, and one more goes below', () => {
    fc.assert(
      fc.property(heldCounts, target, (c, t) => {
        const result = verdict(c, t);
        fc.pre(result.kind === 'can-miss');
        if (result.kind !== 'can-miss') return;
        expect(meetsTarget(addAbsent(c, result.units), t)).toBe(true);
        expect(meetsTarget(addAbsent(c, result.units + 1), t)).toBe(false);
      }),
      { numRuns: 2000 },
    );
  });

  it('attending the needed number reaches target, and one fewer does not', () => {
    fc.assert(
      fc.property(heldCounts, target, (c, t) => {
        const result = verdict(c, t);
        fc.pre(result.kind === 'must-attend');
        if (result.kind !== 'must-attend') return;
        expect(result.units).toBeGreaterThan(0);
        expect(meetsTarget(addPresent(c, result.units), t)).toBe(true);
        expect(meetsTarget(addPresent(c, result.units - 1), t)).toBe(false);
      }),
      { numRuns: 2000 },
    );
  });

  it('agrees with meetsTarget about which side of the line you are on', () => {
    fc.assert(
      fc.property(heldCounts, target, (c, t) => {
        expect(verdict(c, t).kind === 'can-miss').toBe(meetsTarget(c, t));
      }),
    );
  });

  it('is unreachable only at 100% with something missed, and then stays unreachable', () => {
    fc.assert(
      fc.property(heldCounts, target, fc.nat(100000), (c, t, more) => {
        const unreachable = verdict(c, t).kind === 'unreachable';
        expect(unreachable).toBe(t === 100 && c.attended < c.held);
        if (unreachable) expect(meetsTarget(addPresent(c, more), t)).toBe(false);
      }),
    );
  });
});

describe('verdictInSittings, for labs that count as several classes', () => {
  it('holds at the boundary in whole sittings', () => {
    fc.assert(
      fc.property(heldCounts, target, weight, (c, t, w) => {
        const result = verdictInSittings(c, t, w);
        if (result.kind === 'can-miss') {
          expect(meetsTarget(addAbsent(c, result.units * w), t)).toBe(true);
          expect(meetsTarget(addAbsent(c, (result.units + 1) * w), t)).toBe(false);
        }
        if (result.kind === 'must-attend') {
          expect(meetsTarget(addPresent(c, result.units * w), t)).toBe(true);
          expect(meetsTarget(addPresent(c, (result.units - 1) * w), t)).toBe(false);
        }
      }),
      { numRuns: 2000 },
    );
  });

  it('rejects a weight that is not a positive whole number', () => {
    expect(() => verdictInSittings({ attended: 1, held: 1 }, 75, 0)).toThrow(RangeError);
    expect(() => verdictInSittings({ attended: 1, held: 1 }, 75, 1.5)).toThrow(RangeError);
  });
});

describe('verdict, worked examples', () => {
  it('has nothing to say before any class is held', () => {
    expect(verdict({ attended: 0, held: 0 }, 75)).toEqual({ kind: 'no-classes' });
    expect(meetsTarget({ attended: 0, held: 0 }, 100)).toBe(true);
  });

  it('allows no misses at exactly 75%', () => {
    expect(verdict({ attended: 3, held: 4 }, 75)).toEqual({ kind: 'can-miss', units: 0 });
  });

  it('allows 3 misses at 27 of 33', () => {
    expect(verdict({ attended: 27, held: 33 }, 75)).toEqual({ kind: 'can-miss', units: 3 });
  });

  it('needs 5 in a row at 10 of 15', () => {
    expect(verdict({ attended: 10, held: 15 }, 75)).toEqual({ kind: 'must-attend', units: 5 });
  });

  it('handles a 100% target', () => {
    expect(verdict({ attended: 8, held: 8 }, 100)).toEqual({ kind: 'can-miss', units: 0 });
    expect(verdict({ attended: 7, held: 8 }, 100)).toEqual({ kind: 'unreachable' });
  });

  it('handles never having attended', () => {
    expect(verdict({ attended: 0, held: 4 }, 75)).toEqual({ kind: 'must-attend', units: 12 });
  });

  // 0.07 * 100 is 7.000000000000001 in floating point, which would fail this student.
  it('is exact where floating point is not', () => {
    expect(meetsTarget({ attended: 7, held: 100 }, 7)).toBe(true);
  });

  it.each([
    [{ attended: 5, held: 4 }, 75],
    [{ attended: -1, held: 4 }, 75],
    [{ attended: 1.5, held: 4 }, 75],
    [{ attended: 1, held: 4 }, 0],
    [{ attended: 1, held: 4 }, 101],
    [{ attended: 1, held: 4 }, 66.67],
  ])('rejects impossible input %j at %d', (c, t) => {
    expect(() => verdict(c, t)).toThrow(RangeError);
  });
});

describe('formatPercent', () => {
  it('returns null before any class', () => {
    expect(formatPercent({ attended: 0, held: 0 })).toBeNull();
  });

  it('cuts instead of rounding up to the target', () => {
    expect(formatPercent({ attended: 2999, held: 4000 })).toBe('74.9%');
    expect(formatPercent({ attended: 3, held: 4 })).toBe('75%');
    expect(formatPercent({ attended: 2, held: 3 })).toBe('66.6%');
  });

  it('never shows the target when the target is not met', () => {
    fc.assert(
      fc.property(heldCounts, target, (c, t) => {
        fc.pre(!meetsTarget(c, t));
        expect(parseFloat(formatPercent(c) ?? '')).toBeLessThan(t);
      }),
    );
  });
});
