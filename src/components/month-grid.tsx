import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  formatLong,
  formatMonth,
  partsOf,
  shiftMonth,
  WEEKDAYS,
  weekdayShort,
  weeksOf,
  type LocalDate,
  type Month,
} from '@/domain/dates';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { IconButton } from './icon-button';
import { Touchable } from './touchable';
import { Txt } from './txt';

interface Props {
  readonly month: Month;
  readonly onMonth: (month: Month) => void;
  readonly today: LocalDate;
  readonly selected: ReadonlySet<LocalDate>;
  readonly onPress: (date: LocalDate) => void;
  readonly isDisabled?: (date: LocalDate) => boolean;
  /** Extra words for the screen reader, such as "absent". */
  readonly describe?: (date: LocalDate) => string;
  readonly renderMark?: (date: LocalDate) => ReactNode;
}

export function MonthGrid({
  month,
  onMonth,
  today,
  selected,
  onPress,
  isDisabled = () => false,
  describe = () => '',
  renderMark,
}: Props) {
  const theme = useTheme();
  return (
    <View>
      <View style={styles.header}>
        <IconButton
          icon="back"
          label="Previous month"
          onPress={() => onMonth(shiftMonth(month, -1))}
        />
        <Txt variant="heading">{formatMonth(month)}</Txt>
        <IconButton
          icon="forward"
          label="Next month"
          onPress={() => onMonth(shiftMonth(month, 1))}
        />
      </View>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {WEEKDAYS.map((weekday) => (
          <View key={weekday} style={styles.weekday}>
            <Txt variant="small" color="inkSoft" maxFontSizeMultiplier={1.4}>
              {weekdayShort(weekday)}
            </Txt>
          </View>
        ))}
      </View>
      {weeksOf(month).map((week, row) => (
        <View key={row} style={[styles.week, { borderTopWidth: 1, borderColor: theme.rule }]}>
          {week.map((date, column) => {
            if (date === null) return <View key={column} style={styles.cell} />;
            const isSelected = selected.has(date);
            const disabled = isDisabled(date);
            const detail = describe(date);
            return (
              <Touchable
                key={column}
                testID={`day-${date}`}
                accessibilityRole="button"
                accessibilityLabel={[
                  formatLong(date),
                  ...(date === today ? ['today'] : []),
                  ...(detail === '' ? [] : [detail]),
                ].join(', ')}
                accessibilityState={{ selected: isSelected, disabled }}
                disabled={disabled}
                onPress={() => onPress(date)}
                style={({ pressed }) => [
                  styles.cell,
                  isSelected && { backgroundColor: theme.ink },
                  { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
                ]}
              >
                <Txt
                  variant={date === today ? 'strong' : 'body'}
                  color={isSelected ? 'onInk' : 'ink'}
                  style={date === today && styles.today}
                  maxFontSizeMultiplier={1.6}
                >
                  {partsOf(date).day}
                </Txt>
                {isSelected ? null : renderMark?.(date)}
              </Touchable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, alignItems: 'center', paddingBottom: space.xs },
  cell: { flex: 1, minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
  today: { textDecorationLine: 'underline' },
});
