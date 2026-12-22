import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Choices, DateButton, ErrorText, Section, Stepper, TimeButton } from '@/components/form';
import { Gutter, Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { addExtraClass } from '@/data/repository';
import { formatWithYear, isLocalDate } from '@/domain/dates';
import { LIMITS } from '@/domain/limits';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';

export function ExtraClassScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; subjectId?: string }>();
  const { register, today, save } = useAppData();
  const { subjects } = register.data;
  const [subjectId, setSubjectId] = useState<number | null>(
    params.subjectId === undefined ? (subjects[0]?.id ?? null) : Number(params.subjectId),
  );
  const [date, setDate] = useState(
    params.date !== undefined && isLocalDate(params.date) ? params.date : today,
  );
  const [startMin, setStart] = useState(9 * 60);
  const [endMin, setEnd] = useState(10 * 60);
  const [weight, setWeight] = useState(1);
  const [tried, setTried] = useState(false);

  const subject = subjectId === null ? undefined : register.subjects.get(subjectId);
  const error =
    endMin <= startMin
      ? 'The class must end after it starts'
      : subject && date < subject.countFrom
        ? `${subject.name} is tracked from ${formatWithYear(subject.countFrom)}`
        : undefined;

  const submit = async () => {
    setTried(true);
    if (!subject || error !== undefined) return;
    const draft = { subjectId: subject.id, date, startMin, endMin, weight, status: null };
    if (await save((db) => addExtraClass(db, draft))) router.back();
  };

  return (
    <Screen>
      <Gutter>
        <Choices
          options={subjects.map(({ id, name }) => ({ value: id, label: name }))}
          value={subjectId}
          onChange={setSubjectId}
        />
        <Section title="When">
          <DateButton label="Date" value={date} fallback={today} onChange={setDate} />
          <View style={styles.times}>
            <TimeButton
              label="Start"
              value={startMin}
              onChange={(value) => {
                setStart(value);
                setEnd(Math.min(value + Math.max(endMin - startMin, 0), LIMITS.minuteOfDay));
              }}
            />
            <Txt>to</Txt>
            <TimeButton label="End" value={endMin} onChange={setEnd} />
          </View>
          <Stepper
            label="Counts as"
            value={weight}
            min={1}
            max={LIMITS.weight}
            onChange={setWeight}
          />
          <ErrorText>{tried ? error : undefined}</ErrorText>
        </Section>
        <Button kind="solid" label="Add extra class" onPress={submit} style={styles.save} />
      </Gutter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  save: { minHeight: size.action },
});
