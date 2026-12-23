import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Message } from '@/components/message';
import { PenPercent } from '@/components/pen-percent';
import { RegisterStrip } from '@/components/register-strip';
import { Gutter, Screen } from '@/components/screen';
import { Touchable } from '@/components/touchable';
import { Txt } from '@/components/txt';
import { currentStanding } from '@/domain/standing';
import type { AppData, Subject } from '@/domain/types';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export function SubjectsScreen() {
  const router = useRouter();
  const { data } = useAppData().register;
  const add = () => router.push('/subject/edit');

  if (data.subjects.length === 0) {
    return (
      <Screen title="Subjects">
        <Message
          title="No subjects yet"
          body="Add each subject with the days it meets."
          action={{ label: 'Add a subject', onPress: add }}
        />
      </Screen>
    );
  }
  return (
    <Screen title="Subjects">
      {data.subjects.map((subject) => (
        <SubjectRow key={subject.id} data={data} subject={subject} />
      ))}
      <View style={styles.actions}>
        <Gutter>
          <Button kind="solid" label="Add a subject" onPress={add} />
          <Button label="See weekly timetable" onPress={() => router.push('/timetable')} />
        </Gutter>
      </View>
    </Screen>
  );
}

function SubjectRow({ data, subject }: { readonly data: AppData; readonly subject: Subject }) {
  const theme = useTheme();
  const router = useRouter();
  const standing = currentStanding(data, subject);
  const records = data.records.filter(
    (record) => record.subjectId === subject.id && record.date >= subject.countFrom,
  );
  return (
    <Touchable
      ring="inside"
      accessibilityRole="button"
      accessibilityLabel={[subject.name, standing.percent, standing.sentence]
        .filter((part) => part !== null)
        .join('. ')}
      onPress={() => router.push({ pathname: '/subject/[id]', params: { id: subject.id } })}
      style={({ pressed }) => [
        styles.row,
        { borderColor: theme.rule, backgroundColor: pressed ? theme.raised : theme.page },
      ]}
    >
      <View style={styles.words}>
        <Txt variant="heading">{subject.name}</Txt>
        <Txt>{standing.sentence}</Txt>
        <RegisterStrip records={records} />
      </View>
      <PenPercent standing={standing} />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    borderTopWidth: 1,
    paddingLeft: size.gutter,
    paddingRight: space.sm,
    paddingVertical: space.md,
  },
  words: { flex: 1, gap: space.xs },
  actions: { paddingTop: space.lg },
});
