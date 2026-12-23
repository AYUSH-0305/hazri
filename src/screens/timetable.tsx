import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Message } from '@/components/message';
import { Screen } from '@/components/screen';
import { Touchable } from '@/components/touchable';
import { Txt } from '@/components/txt';
import { formatTime, WEEKDAYS, weekdayName } from '@/domain/dates';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export function TimetableScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { data, subjects } = useAppData().register;
  const days = WEEKDAYS.map((weekday) => ({
    weekday,
    slots: data.slots.filter((slot) => slot.weekday === weekday),
  })).filter((day) => day.slots.length > 0);

  if (days.length === 0) {
    return (
      <Screen>
        <Message
          title="No weekly classes"
          body="Open a subject, choose Edit, and add the days it meets."
        />
      </Screen>
    );
  }
  return (
    <Screen>
      {days.map(({ weekday, slots }) => (
        <View key={weekday} style={styles.day}>
          <Txt variant="heading" accessibilityRole="header" style={styles.name}>
            {weekdayName(weekday)}
          </Txt>
          {slots.map((slot) => (
            <Touchable
              ring="inside"
              key={slot.id}
              accessibilityRole="button"
              accessibilityHint="Opens the subject for editing"
              onPress={() =>
                router.push({ pathname: '/subject/edit', params: { id: slot.subjectId } })
              }
              style={({ pressed }) => [
                styles.row,
                { borderColor: theme.rule, backgroundColor: pressed ? theme.raised : theme.page },
              ]}
            >
              <Txt variant="strong">{subjects.get(slot.subjectId)?.name}</Txt>
              <Txt color="inkSoft">
                {formatTime(slot.startMin)} to {formatTime(slot.endMin)}
                {slot.weight > 1 ? `. Counts as ${slot.weight}` : ''}
              </Txt>
            </Touchable>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  day: { paddingBottom: space.lg },
  name: { paddingHorizontal: size.gutter, paddingBottom: space.xs },
  row: {
    borderTopWidth: 1,
    paddingHorizontal: size.gutter,
    paddingVertical: space.sm,
    minHeight: size.action,
  },
});
