import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Message } from '@/components/message';
import { MonthGrid } from '@/components/month-grid';
import { PenPercent } from '@/components/pen-percent';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { formatShort, monthOf, type LocalDate } from '@/domain/dates';
import { planDaysOff, type SubjectPlan } from '@/domain/planner';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';
import { useLargeText, useShortScreen, useTheme } from '@/theme/use-theme';

export function PlannerScreen() {
  const theme = useTheme();
  const large = useLargeText();
  const short = useShortScreen();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { register, today } = useAppData();
  const [month, setMonth] = useState(() => monthOf(today));
  const [picked, setPicked] = useState<ReadonlySet<LocalDate>>(new Set());

  if (register.data.subjects.length === 0) {
    return (
      <Screen title="Planner">
        <Message
          title="Nothing to plan yet"
          body="Add your subjects first. Then pick days off here to see what they cost."
          action={{ label: 'Add a subject', onPress: () => router.push('/subject/edit') }}
        />
      </Screen>
    );
  }

  // A day picked before midnight may now be in the past.
  const daysOff = new Set([...picked].filter((date) => date >= today));
  const toggle = (date: LocalDate) => {
    const next = new Set(daysOff);
    if (!next.delete(date)) next.add(date);
    setPicked(next);
  };
  const plans = planDaysOff(register, today, daysOff);
  const lastDay = [...daysOff].sort().at(-1);

  const title = (
    <Txt variant="title" accessibilityRole="header" style={styles.title}>
      Planner
    </Txt>
  );
  const results = (
    <>
      <Txt style={styles.intro} accessibilityLiveRegion="polite">
        {lastDay === undefined
          ? 'Pick the days you want off. Nothing is saved.'
          : `${daysOff.size} ${daysOff.size === 1 ? 'day' : 'days'} off. This is where you would stand after ${formatShort(lastDay)} if you attend everything else.`}
      </Txt>
      {lastDay === undefined
        ? null
        : plans.map((plan) => <PlanRow key={plan.subject.id} plan={plan} />)}
    </>
  );
  const calendar = (
    <View
      style={[styles.calendar, { backgroundColor: theme.raised, borderTopColor: theme.boxLine }]}
    >
      <MonthGrid
        month={month}
        onMonth={setMonth}
        today={today}
        selected={daysOff}
        onPress={toggle}
        isDisabled={(date) => date < today}
        describe={(date) => (daysOff.has(date) ? 'day off' : '')}
      />
      {daysOff.size === 0 ? null : (
        <Button kind="plain" label="Clear days" onPress={() => setPicked(new Set())} />
      )}
    </View>
  );

  const page = [styles.page, { backgroundColor: theme.page, paddingTop: insets.top }];
  // Docked, the calendar would leave no room for results here, so the whole page scrolls instead. It
  // comes first so that it stays still while the results below it grow.
  if (large || short) {
    return (
      <View style={page}>
        <ScrollView>
          {title}
          {calendar}
          {results}
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={page}>
      <ScrollView>
        {title}
        {results}
      </ScrollView>
      {calendar}
    </View>
  );
}

function PlanRow({ plan }: { readonly plan: SubjectPlan }) {
  const theme = useTheme();
  const { subject, before, after, missed } = plan;
  return (
    <View style={[styles.row, { borderTopColor: theme.rule }]}>
      <View style={styles.words}>
        <Txt variant="heading">{subject.name}</Txt>
        <Txt>{after.sentence}</Txt>
        <Txt variant="small" color="inkSoft">
          {missed === 0
            ? 'Misses nothing'
            : `Misses ${missed} ${missed === 1 ? 'class' : 'classes'}`}
          {before.percent === null ? '' : `. Now ${before.percent}`}
        </Txt>
      </View>
      <PenPercent standing={after} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  title: { paddingHorizontal: size.gutter, paddingTop: space.lg },
  intro: { paddingHorizontal: size.gutter, paddingVertical: space.sm },
  row: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingLeft: size.gutter,
    paddingRight: space.sm,
    paddingVertical: space.sm,
    gap: space.sm,
  },
  words: { flex: 1 },
  calendar: { borderTopWidth: 1, paddingHorizontal: space.sm },
});
