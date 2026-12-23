import { StyleSheet, View } from 'react-native';

import { formatTime } from '@/domain/dates';
import type { ClassOccurrence } from '@/domain/schedule';
import type { Status } from '@/domain/types';
import { size } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Touchable } from './touchable';
import { Txt } from './txt';

export const STATUS_LETTER: Record<Status, string> = { present: 'P', absent: 'A', cancelled: 'C' };
const STATUSES: readonly Status[] = ['present', 'absent', 'cancelled'];

interface Props {
  readonly item: ClassOccurrence;
  /** A class that hasn't happened can be known to be cancelled, but not attended or missed. */
  readonly future: boolean;
  /** Receives null when the current mark is tapped again. */
  readonly onMark: (item: ClassOccurrence, status: Status | null) => void;
}

/** The three ruled boxes at the end of a register row. */
export function MarkBoxes({ item, future, onMark }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {STATUSES.map((status, index) => {
        const selected = item.status === status;
        const disabled = future && status !== 'cancelled' && !selected;
        const fill = status === 'absent' ? theme.pen : theme.ink;
        return (
          <Touchable
            key={status}
            accessibilityRole="button"
            accessibilityLabel={`${selected ? 'Clear' : 'Mark'} ${item.subject.name}, ${formatTime(item.startMin)}, ${status}`}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onMark(item, selected ? null : status)}
            style={({ pressed }) => [
              styles.box,
              { borderColor: theme.boxLine },
              index > 0 && styles.joined,
              selected && { backgroundColor: fill, borderColor: fill },
              { opacity: disabled ? 0.35 : pressed ? 0.7 : 1 },
            ]}
          >
            <Txt
              variant={selected ? 'strong' : 'body'}
              color={selected ? (status === 'absent' ? 'onPen' : 'onInk') : 'inkSoft'}
              maxFontSizeMultiplier={1.6}
            >
              {STATUS_LETTER[status]}
            </Txt>
          </Touchable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  box: {
    width: size.touch,
    height: size.touch,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joined: { marginLeft: -1 },
});
