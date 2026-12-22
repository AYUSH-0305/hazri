import { Alert } from 'react-native';

/** Wednesday 23 December 2026, 10:30 am. */
export const NOW = new Date(2026, 11, 23, 10, 30);

/** Holds the date at NOW and silences native dialogs. Timers stay real, so promises work normally. */
export function fixClock(): void {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: REAL_TIMERS });
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });
}

const REAL_TIMERS: FakeableAPI[] = [
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'setImmediate',
  'clearImmediate',
  'queueMicrotask',
  'nextTick',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'performance',
];
