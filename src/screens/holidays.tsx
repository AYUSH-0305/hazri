import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { DateButton, Field, Section } from '@/components/form';
import { Gutter, Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { addHoliday, deleteHoliday } from '@/data/repository';
import { formatWithYear, type LocalDate } from '@/domain/dates';
import { LIMITS } from '@/domain/limits';
import { useAppData } from '@/state/app-data';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export function HolidaysScreen() {
  const theme = useTheme();
  const { register, today, save } = useAppData();
  const { holidays } = register.data;
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [startDate, setStart] = useState<LocalDate>(today);
  const [endDate, setEnd] = useState<LocalDate>(today);

  const add = async () => {
    const trimmed = name.trim();
    if (trimmed === '' || trimmed.length > LIMITS.nameLength) {
      setError(trimmed === '' ? 'Enter a name' : `Use ${LIMITS.nameLength} letters or fewer`);
      return;
    }
    setError(undefined);
    if (await save((db) => addHoliday(db, { name: trimmed, startDate, endDate }))) setName('');
  };

  return (
    <Screen>
      <Gutter>
        <Txt color="inkSoft">
          Timetable classes are skipped on these days. Classes you have already marked still count.
        </Txt>
        {holidays.map((holiday) => (
          <View key={holiday.id} style={[styles.row, { borderTopColor: theme.rule }]}>
            <View style={styles.words}>
              <Txt variant="strong">{holiday.name}</Txt>
              <Txt color="inkSoft">
                {formatWithYear(holiday.startDate)}
                {holiday.endDate === holiday.startDate
                  ? ''
                  : ` to ${formatWithYear(holiday.endDate)}`}
              </Txt>
            </View>
            <Button
              kind="plain"
              danger
              label="Remove"
              accessibilityLabel={`Remove ${holiday.name}`}
              onPress={() => void save((db) => deleteHoliday(db, holiday.id))}
            />
          </View>
        ))}
        <Section title="Add a holiday">
          <Field label="Name" value={name} onChange={setName} error={error} />
          <View style={styles.dates}>
            <DateButton
              label="First day"
              value={startDate}
              fallback={today}
              onChange={(date) => {
                setStart(date);
                if (date > endDate) setEnd(date);
              }}
            />
            <DateButton
              label="Last day"
              value={endDate}
              fallback={startDate}
              min={startDate}
              onChange={setEnd}
            />
          </View>
          <Button kind="solid" label="Add holiday" onPress={add} />
        </Section>
      </Gutter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, paddingTop: space.md },
  words: { flex: 1 },
  dates: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
