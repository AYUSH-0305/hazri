import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ClassRow } from '@/components/class-row';
import { IconButton } from '@/components/icon-button';
import { MarkDock, type LastMark } from '@/components/mark-dock';
import { Message } from '@/components/message';
import { Txt } from '@/components/txt';
import { deleteExtraClass, setMark } from '@/data/repository';
import { addDays, formatLong, formatTime, type LocalDate } from '@/domain/dates';
import {
  classesOn,
  holidayOn,
  unmarkedBefore,
  type ClassOccurrence,
  type Register,
} from '@/domain/schedule';
import { currentStanding } from '@/domain/standing';
import type { Status } from '@/domain/types';
import { markHaptic } from '@/platform/haptics';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export function TodayScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { register, today, save } = useAppData();
  // null follows today, so the screen moves on by itself at midnight.
  const [picked, setPicked] = useState<LocalDate | null>(null);
  const [last, setLast] = useState<LastMark | null>(null);

  const date = picked ?? today;
  const isToday = date === today;
  const future = date > today;
  const classes = classesOn(register, date);
  const marked = classes.filter((item) => item.status !== null).length;
  const earlier = isToday ? unmarkedBefore(register, today) : null;

  const goTo = (next: LocalDate) => {
    setPicked(next === today ? null : next);
    setLast(null);
  };

  const mark = async (item: ClassOccurrence, status: Status | null) => {
    markHaptic(status);
    if (await save((db) => setMark(db, item, status))) setLast({ item, status });
  };

  const undo = async ({ item }: LastMark) => {
    markHaptic(null);
    if (await save((db) => setMark(db, item, item.status))) setLast(null);
  };

  const remove = async (item: ClassOccurrence) => {
    const { recordId } = item;
    if (recordId !== null && (await save((db) => deleteExtraClass(db, recordId)))) setLast(null);
  };

  if (register.data.subjects.length === 0) {
    return (
      <View style={[styles.page, { backgroundColor: theme.page, paddingTop: insets.top }]}>
        <Message
          title="Start your register"
          body="Add a subject and the days it meets. Hazri then tells you how many classes you can miss."
          action={{ label: 'Add a subject', onPress: () => router.push('/subject/edit') }}
        />
      </View>
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: theme.page, paddingTop: insets.top }]}>
      <View style={[styles.header, { borderBottomColor: theme.rule }]}>
        <View style={styles.headerWords}>
          <Txt variant="title" accessibilityRole="header">
            {formatLong(date)}
          </Txt>
          <Txt color="inkSoft">{summary(register, date, classes.length, marked)}</Txt>
        </View>
        <IconButton icon="back" label="Previous day" onPress={() => goTo(addDays(date, -1))} />
        <IconButton icon="forward" label="Next day" onPress={() => goTo(addDays(date, 1))} />
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {earlier ? (
          <View style={styles.link}>
            <Button
              kind="plain"
              label={`Mark ${earlier.count} earlier ${earlier.count === 1 ? 'class' : 'classes'}`}
              onPress={() => goTo(earlier.earliest)}
            />
          </View>
        ) : null}
        {isToday ? null : (
          <View style={styles.link}>
            <Button kind="plain" label="Back to today" onPress={() => goTo(today)} />
          </View>
        )}
        {classes.map((item) => (
          <ClassRow
            key={item.key}
            item={item}
            title={item.subject.name}
            note={currentStanding(register.data, item.subject).sentence}
            future={future}
            onMark={mark}
            onRemove={remove}
          />
        ))}
        {classes.length === 0 ? (
          <Txt style={styles.link}>
            {nextClass(register, date) ?? 'No classes in the next two weeks.'}
          </Txt>
        ) : null}
        <View style={styles.link}>
          <Button
            kind="plain"
            label="Add extra class"
            onPress={() => router.push({ pathname: '/extra-class', params: { date } })}
          />
        </View>
      </ScrollView>

      {future || classes.length === 0 ? null : (
        <MarkDock register={register} classes={classes} last={last} onMark={mark} onUndo={undo} />
      )}
    </View>
  );
}

function summary(register: Register, date: LocalDate, total: number, marked: number): string {
  if (total > 0) return `${marked} of ${total} marked`;
  const holiday = holidayOn(register.data, date);
  return holiday ? `Holiday: ${holiday.name}` : 'No classes';
}

function nextClass(register: Register, after: LocalDate): string | null {
  for (let days = 1; days <= 14; days++) {
    const date = addDays(after, days);
    const [first] = classesOn(register, date);
    if (first) {
      return `Next class: ${first.subject.name}, ${formatLong(date)} at ${formatTime(first.startMin)}.`;
    }
  }
  return null;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: size.gutter,
    paddingRight: space.xs,
    paddingTop: space.md,
    paddingBottom: space.md,
    borderBottomWidth: 1,
  },
  headerWords: { flex: 1 },
  list: { paddingBottom: space.lg },
  link: { paddingHorizontal: size.gutter, paddingVertical: space.xs },
});
