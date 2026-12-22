import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';

import type { Status } from '@/domain/types';

/** Absent feels different from the other two, so a wrong tap can be noticed without looking. */
export function markHaptic(status: Status | null): void {
  const type = status === 'absent' ? AndroidHaptics.Reject : AndroidHaptics.Confirm;
  // Phones without a motor reject this. The mark itself has worked, so there is nothing to report.
  performAndroidHapticsAsync(type).catch(() => undefined);
}
