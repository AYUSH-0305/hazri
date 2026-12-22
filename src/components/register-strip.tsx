import { StyleSheet, View } from 'react-native';

import type { ClassRecord } from '@/domain/types';
import { useTheme } from '@/theme/use-theme';

import { STATUS_LETTER } from './mark-boxes';
import { Txt } from './txt';

const SHOWN = 8;

/** A subject's latest marks as one row of the register, oldest first. */
export function RegisterStrip({ records }: { readonly records: readonly ClassRecord[] }) {
  const theme = useTheme();
  const marks = records.flatMap(({ id, status }) => (status === null ? [] : [{ id, status }]));
  const latest = marks.slice(-SHOWN);
  if (latest.length === 0) return null;
  return (
    <View
      accessible
      accessibilityLabel={`Latest marks: ${latest.map((mark) => mark.status).join(', ')}`}
      style={styles.row}
    >
      {latest.map((mark, index) => (
        <View
          key={mark.id}
          style={[styles.box, { borderColor: theme.rule }, index > 0 && styles.joined]}
        >
          <Txt
            variant="small"
            color={mark.status === 'absent' ? 'pen' : mark.status === 'present' ? 'ink' : 'inkSoft'}
            style={mark.status === 'absent' && styles.absent}
          >
            {STATUS_LETTER[mark.status]}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  box: {
    minWidth: 26,
    minHeight: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joined: { marginLeft: -1 },
  absent: { fontWeight: '700' },
});
