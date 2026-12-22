import { StyleSheet, View } from 'react-native';

import { formatTime } from '@/domain/dates';
import type { ClassOccurrence, Register } from '@/domain/schedule';
import { currentStanding } from '@/domain/standing';
import type { Status } from '@/domain/types';
import { size, space } from '@/theme/tokens';
import { useLargeText, useTheme } from '@/theme/use-theme';

import { Button } from './button';
import { Txt } from './txt';

/** The latest change. `item` is the class as it was before, which is what undo restores. */
export interface LastMark {
  readonly item: ClassOccurrence;
  readonly status: Status | null;
}

interface Props {
  readonly register: Register;
  readonly classes: readonly ClassOccurrence[];
  readonly last: LastMark | null;
  readonly onMark: (item: ClassOccurrence, status: Status) => void;
  readonly onUndo: (last: LastMark) => void;
}

/** The earliest unmarked class with big buttons, where a thumb rests. */
export function MarkDock({ register, classes, last, onMark, onUndo }: Props) {
  const theme = useTheme();
  const large = useLargeText();
  const next = classes.find((item) => item.status === null);
  return (
    <View style={[styles.dock, { backgroundColor: theme.raised, borderTopColor: theme.boxLine }]}>
      {next ? (
        <>
          <View>
            <Txt variant="heading">
              {next.subject.name}, {formatTime(next.startMin)}
            </Txt>
            <Txt>{currentStanding(register.data, next.subject).sentence}</Txt>
          </View>
          <View style={[styles.actions, large && styles.stacked]}>
            <DockButton label="Present" item={next} status="present" onMark={onMark} solid />
            <DockButton label="Absent" item={next} status="absent" onMark={onMark} danger />
            <DockButton label="Cancelled" item={next} status="cancelled" onMark={onMark} />
          </View>
        </>
      ) : (
        <Txt variant="heading">All marked for this day</Txt>
      )}
      {last ? (
        <View style={styles.undo} accessibilityLiveRegion="polite">
          <Txt variant="small" style={styles.undoWords}>
            {last.status === null
              ? `Cleared ${last.item.subject.name}`
              : `Marked ${last.item.subject.name} ${last.status}`}
          </Txt>
          <Button
            kind="plain"
            label="Undo"
            onPress={() => onUndo(last)}
            style={styles.undoButton}
          />
        </View>
      ) : null}
    </View>
  );
}

function DockButton({
  label,
  item,
  status,
  onMark,
  solid = false,
  danger = false,
}: {
  readonly label: string;
  readonly item: ClassOccurrence;
  readonly status: Status;
  readonly onMark: Props['onMark'];
  readonly solid?: boolean;
  readonly danger?: boolean;
}) {
  const large = useLargeText();
  return (
    <Button
      kind={solid ? 'solid' : 'outline'}
      danger={danger}
      label={label}
      accessibilityLabel={`${label}: ${item.subject.name}, ${formatTime(item.startMin)}`}
      testID={`dock-${status}`}
      onPress={() => onMark(item, status)}
      style={large ? styles.stackedAction : styles.action}
    />
  );
}

const styles = StyleSheet.create({
  dock: {
    borderTopWidth: 1,
    paddingHorizontal: size.gutter,
    paddingVertical: space.md,
    gap: space.md,
  },
  actions: { flexDirection: 'row', gap: space.sm },
  stacked: { flexDirection: 'column' },
  action: { flex: 1, minHeight: size.action, paddingHorizontal: space.xs },
  stackedAction: { minHeight: size.action },
  undo: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  undoWords: { flex: 1 },
  undoButton: { alignSelf: 'center', paddingHorizontal: space.md },
});
