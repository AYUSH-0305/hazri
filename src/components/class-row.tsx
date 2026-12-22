import { StyleSheet, View } from 'react-native';

import { formatTime } from '@/domain/dates';
import type { ClassOccurrence } from '@/domain/schedule';
import type { Status } from '@/domain/types';
import { size, space } from '@/theme/tokens';
import { useLargeText, useTheme } from '@/theme/use-theme';

import { Button } from './button';
import { MarkBoxes } from './mark-boxes';
import { Txt } from './txt';

interface Props {
  readonly item: ClassOccurrence;
  readonly title: string;
  readonly note?: string;
  readonly future: boolean;
  readonly onMark: (item: ClassOccurrence, status: Status | null) => void;
  /** Given only where extra classes can be removed. */
  readonly onRemove?: (item: ClassOccurrence) => void;
}

/** One class as a line of the register: time, red margin, name, then the mark boxes. */
export function ClassRow({ item, title, note, future, onMark, onRemove }: Props) {
  const theme = useTheme();
  const large = useLargeText();
  const boxes = <MarkBoxes item={item} future={future} onMark={onMark} />;
  const details = [
    item.weight > 1 ? `Counts as ${item.weight}` : null,
    item.slotId === null ? 'Extra class' : null,
  ].filter((detail) => detail !== null);

  return (
    <View style={[styles.row, { borderBottomColor: theme.rule }]}>
      {large ? null : (
        <View style={styles.time}>
          <Txt variant="small">{formatTime(item.startMin)}</Txt>
        </View>
      )}
      <View style={[styles.main, { borderLeftColor: theme.pen }, large && styles.mainLarge]}>
        <View style={styles.words}>
          {large ? <Txt variant="small">{formatTime(item.startMin)}</Txt> : null}
          <Txt variant="heading">{title}</Txt>
          {note === undefined ? null : (
            <Txt variant="small" color="inkSoft">
              {note}
            </Txt>
          )}
          {details.length === 0 ? null : (
            <Txt variant="small" color="inkSoft">
              {details.join('. ')}
            </Txt>
          )}
          {onRemove && item.slotId === null ? (
            <Button
              kind="plain"
              danger
              label="Remove"
              accessibilityLabel={`Remove extra class at ${formatTime(item.startMin)}`}
              onPress={() => onRemove(item)}
            />
          ) : null}
        </View>
        {boxes}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderBottomWidth: 1 },
  time: { width: size.margin, paddingLeft: space.sm, paddingTop: space.md + 3 },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderLeftWidth: 1.5,
    paddingLeft: space.md,
    paddingRight: space.md,
    paddingVertical: space.sm,
    minHeight: 72,
  },
  mainLarge: { flexDirection: 'column', alignItems: 'flex-start', marginLeft: space.md },
  words: { flex: 1 },
});
