import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ClassRow } from '@/components/class-row';
import { STATUS_LETTER } from '@/components/mark-boxes';
import { Message } from '@/components/message';
import { MonthGrid } from '@/components/month-grid';
import { PenPercent } from '@/components/pen-percent';
import { Gutter, Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { deleteExtraClass, setMark } from '@/data/repository';
import { formatLong, formatTime, formatWithYear, monthOf, type LocalDate } from '@/domain/dates';
import { classesOn, holidayOn, type ClassOccurrence } from '@/domain/schedule';
import { currentStanding, semesterWarning } from '@/domain/standing';
import type { Status, Subject } from '@/domain/types';
import { markHaptic } from '@/platform/haptics';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const subject = useAppData().register.subjects.get(Number(id));
  if (!subject) {
    return (
      <Screen>
        <Message title="Subject not found" body="It may have been deleted. Go back to Subjects." />
      </Screen>
    );
  }
  return <SubjectDetail subject={subject} />;
}

function SubjectDetail({ subject }: { readonly subject: Subject }) {
  const router = useRouter();
  const theme = useTheme();
  const { register, today, save } = useAppData();
  const [month, setMonth] = useState(() => monthOf(today));
  const [date, setDate] = useState<LocalDate>(today);

  const standing = currentStanding(register.data, subject);
  const warning = semesterWarning(register, subject, standing.counts, today);
  const classesFor = (day: LocalDate) =>
    classesOn(register, day).filter((item) => item.subject.id === subject.id);
  const classes = classesFor(date);

  const mark = (item: ClassOccurrence, status: Status | null) => {
    markHaptic(status);
    void save((db) => setMark(db, item, status));
  };
  const remove = ({ recordId }: ClassOccurrence) => {
    if (recordId !== null) void save((db) => deleteExtraClass(db, recordId));
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              kind="plain"
              label="Edit"
              accessibilityLabel={`Edit ${subject.name}`}
              onPress={() => router.push({ pathname: '/subject/edit', params: { id: subject.id } })}
              style={styles.edit}
            />
          ),
        }}
      />
      <Gutter>
        <View>
          <Txt variant="title" accessibilityRole="header">
            {subject.name}
          </Txt>
          <PenPercent standing={standing} variant="figure" />
          <Txt variant="heading">{standing.sentence}</Txt>
          <Txt color="inkSoft">
            {standing.counts.attended} of {standing.counts.held} attended. Target {standing.target}
            %.
          </Txt>
          {warning === null ? null : (
            <Txt variant="strong" color="pen" style={styles.warning}>
              {warning}
            </Txt>
          )}
        </View>
      </Gutter>

      <View style={styles.calendar}>
        <MonthGrid
          month={month}
          onMonth={setMonth}
          today={today}
          selected={new Set([date])}
          onPress={setDate}
          isDisabled={(day) => day < subject.countFrom}
          describe={(day) =>
            classesFor(day)
              .map((item) => item.status ?? 'not marked')
              .join(' and ')
          }
          renderMark={(day) => <DayMarks classes={classesFor(day)} />}
        />
      </View>

      <Txt variant="heading" accessibilityRole="header" style={styles.dayTitle}>
        {formatLong(date)}
      </Txt>
      <View style={{ borderTopWidth: 1, borderTopColor: theme.rule }}>
        {classes.map((item) => (
          <ClassRow
            key={item.key}
            item={item}
            title={`Until ${formatTime(item.endMin)}`}
            future={date > today}
            onMark={mark}
            onRemove={remove}
          />
        ))}
      </View>
      <Gutter>
        {classes.length === 0 ? (
          <Txt color="inkSoft" style={styles.empty}>
            {holidayOn(register.data, date)?.name ?? 'No class on this day.'}
          </Txt>
        ) : null}
        <Button
          kind="plain"
          label="Add extra class"
          disabled={date < subject.countFrom}
          onPress={() =>
            router.push({ pathname: '/extra-class', params: { date, subjectId: subject.id } })
          }
        />
        {subject.openingHeld > 0 ? (
          <Txt variant="small" color="inkSoft">
            Includes {subject.openingAttended} of {subject.openingHeld} from before{' '}
            {formatWithYear(subject.countFrom)}.
          </Txt>
        ) : null}
      </Gutter>
    </Screen>
  );
}

function DayMarks({ classes }: { readonly classes: readonly ClassOccurrence[] }) {
  if (classes.length === 0) return null;
  return (
    <View style={styles.marks}>
      {classes.map((item) => (
        <Txt
          key={item.key}
          variant="small"
          color={item.status === 'absent' ? 'pen' : item.status === 'present' ? 'ink' : 'inkSoft'}
          maxFontSizeMultiplier={1.3}
          style={styles.mark}
        >
          {item.status === null ? '•' : STATUS_LETTER[item.status]}
        </Txt>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  edit: { alignSelf: 'center', paddingHorizontal: space.sm },
  warning: { paddingTop: space.sm },
  calendar: { paddingTop: space.lg, paddingHorizontal: space.sm },
  dayTitle: { paddingHorizontal: size.gutter, paddingTop: space.lg, paddingBottom: space.sm },
  empty: { paddingTop: space.md },
  marks: { flexDirection: 'row', gap: 3 },
  mark: { fontWeight: '700', lineHeight: 18 },
});
