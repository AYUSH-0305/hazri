import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { DateButton, ErrorText, Field, Section, Stepper, TimeButton } from '@/components/form';
import { Gutter, Screen } from '@/components/screen';
import { Txt } from '@/components/txt';
import { deleteSubject, saveSubject } from '@/data/repository';
import { WEEKDAYS, weekdayName, weekdayShort, type LocalDate } from '@/domain/dates';
import { LIMITS } from '@/domain/limits';
import {
  checkSubjectForm,
  type FormErrors,
  type FormSlot,
  type SubjectForm,
} from '@/domain/subject-form';
import type { AppData, Subject, Weekday } from '@/domain/types';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** Slots without an id need a stable key while they are being edited. */
type KeyedSlot = FormSlot & { readonly key: number };
type FormState = Omit<SubjectForm, 'slots'> & { readonly slots: readonly KeyedSlot[] };

const FIRST_CLASS = { startMin: 9 * 60, endMin: 10 * 60, weight: 1 };

function initialForm(data: AppData, subject: Subject | undefined, today: LocalDate): FormState {
  if (!subject)
    return { name: '', target: '', held: '', attended: '', countFrom: today, slots: [] };
  return {
    name: subject.name,
    target: subject.target === null ? '' : String(subject.target),
    held: subject.openingHeld === 0 ? '' : String(subject.openingHeld),
    attended: subject.openingAttended === 0 ? '' : String(subject.openingAttended),
    countFrom: subject.countFrom,
    slots: data.slots
      .filter((slot) => slot.subjectId === subject.id)
      .map((slot) => ({ ...slot, key: slot.id })),
  };
}

export function SubjectFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { register, today, save } = useAppData();
  const existing = register.subjects.get(Number(params.id));
  const [form, setForm] = useState(() => initialForm(register.data, existing, today));
  const [errors, setErrors] = useState<FormErrors>({});
  const change = (part: Partial<FormState>) => setForm((current) => ({ ...current, ...part }));

  const addSlot = (weekday: Weekday) => {
    // Most subjects keep one time all week, so copy the last one.
    const { startMin, endMin, weight } = form.slots.at(-1) ?? FIRST_CLASS;
    const key = Math.min(0, ...form.slots.map((slot) => slot.key)) - 1;
    change({ slots: [...form.slots, { id: null, key, weekday, startMin, endMin, weight }] });
  };
  const editSlot = (key: number, part: Partial<KeyedSlot>) =>
    change({ slots: form.slots.map((slot) => (slot.key === key ? { ...slot, ...part } : slot)) });
  const removeSlot = (key: number) =>
    change({ slots: form.slots.filter((slot) => slot.key !== key) });

  const submit = async () => {
    const result = checkSubjectForm(form);
    setErrors(result.ok ? {} : result.errors);
    if (!result.ok) return;
    if (await save((db) => saveSubject(db, { id: existing?.id ?? null, ...result.value }))) {
      router.back();
    }
  };

  const confirmDelete = (subject: Subject) =>
    Alert.alert(`Delete ${subject.name}?`, 'Its timetable and every mark will be deleted.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (await save((db) => deleteSubject(db, subject.id))) router.dismissAll();
        },
      },
    ]);

  return (
    <Screen>
      <Gutter>
        <Field
          label="Subject name"
          testID="subject-name"
          value={form.name}
          onChange={(name) => change({ name })}
          error={errors.name}
        />
        <Section
          title="Weekly classes"
          note="Tap a day to add a class. Tap again for a second one."
        >
          <View style={styles.days}>
            {WEEKDAYS.map((weekday) => (
              <Button
                key={weekday}
                label={weekdayShort(weekday)}
                accessibilityLabel={`Add a class on ${weekdayName(weekday)}`}
                testID={`add-day-${weekday}`}
                onPress={() => addSlot(weekday)}
                style={styles.dayButton}
              />
            ))}
          </View>
          {form.slots.map((slot) => (
            <SlotEditor
              key={slot.key}
              slot={slot}
              onChange={(part) => editSlot(slot.key, part)}
              onRemove={() => removeSlot(slot.key)}
            />
          ))}
          <ErrorText>{errors.slots}</ErrorText>
        </Section>

        <Section title="Required percentage">
          <Field
            label={`Leave blank to use your default, ${register.data.settings.defaultTarget}%`}
            value={form.target}
            onChange={(target) => change({ target })}
            keyboardType="number-pad"
            error={errors.target}
          />
        </Section>

        <Section
          title="Starting counts"
          note="Joining mid-semester? Enter the totals so far. A lab that counts as 2 adds 2."
        >
          <View style={styles.wrap}>
            <Field
              label="Classes held"
              placeholder="0"
              value={form.held}
              onChange={(held) => change({ held })}
              keyboardType="number-pad"
              error={errors.held}
            />
            <Field
              label="Classes attended"
              placeholder="0"
              value={form.attended}
              onChange={(attended) => change({ attended })}
              keyboardType="number-pad"
              error={errors.attended}
            />
          </View>
          <DateButton
            label="Mark classes in Hazri from"
            value={form.countFrom}
            fallback={today}
            max={today}
            onChange={(countFrom) => change({ countFrom })}
          />
          <Txt variant="small" color="inkSoft">
            The totals cover everything before this date.
          </Txt>
        </Section>

        <Button
          kind="solid"
          label="Save subject"
          testID="save-subject"
          onPress={submit}
          style={styles.save}
        />
        {existing ? (
          <Button danger label="Delete subject" onPress={() => confirmDelete(existing)} />
        ) : null}
      </Gutter>
    </Screen>
  );
}

function SlotEditor({
  slot,
  onChange,
  onRemove,
}: {
  readonly slot: FormSlot;
  readonly onChange: (part: Partial<FormSlot>) => void;
  readonly onRemove: () => void;
}) {
  const theme = useTheme();
  const day = weekdayName(slot.weekday);
  return (
    <View style={[styles.slot, { borderTopColor: theme.rule }]}>
      <View style={styles.slotTop}>
        <Txt variant="strong" style={styles.day}>
          {day}
        </Txt>
        <Button
          kind="plain"
          danger
          label="Remove"
          accessibilityLabel={`Remove ${day} class`}
          onPress={onRemove}
        />
      </View>
      <View style={styles.times}>
        <TimeButton
          label={`${day} start`}
          value={slot.startMin}
          onChange={(startMin) =>
            // Keep the length, unless that would run past midnight.
            onChange({
              startMin,
              endMin: Math.min(startMin + (slot.endMin - slot.startMin), LIMITS.minuteOfDay),
            })
          }
        />
        <Txt>to</Txt>
        <TimeButton
          label={`${day} end`}
          value={slot.endMin}
          onChange={(endMin) => onChange({ endMin })}
        />
      </View>
      <Stepper
        label="Counts as"
        value={slot.weight}
        min={1}
        max={LIMITS.weight}
        onChange={(weight) => onChange({ weight })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  // Seven fit across most phones. Narrower ones wrap.
  dayButton: { minWidth: size.touch, flexGrow: 1, paddingHorizontal: 0 },
  slot: { borderTopWidth: 1, paddingTop: space.sm, gap: space.sm },
  slotTop: { flexDirection: 'row', alignItems: 'center' },
  day: { flex: 1 },
  times: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  save: { minHeight: size.action },
});
