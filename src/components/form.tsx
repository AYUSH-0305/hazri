import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import type { ReactNode } from 'react';
import { StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import {
  formatTime,
  formatWithYear,
  localDateOf,
  minuteOfDay,
  toMoment,
  type LocalDate,
} from '@/domain/dates';
import { FONT_FAMILY, size, space, textStyles } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Button } from './button';
import { Touchable } from './touchable';
import { Txt } from './txt';

export function Section({
  title,
  note,
  children,
}: {
  readonly title: string;
  readonly note?: string;
  readonly children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { borderTopColor: theme.rule }]}>
      <Txt variant="heading" accessibilityRole="header">
        {title}
      </Txt>
      {note === undefined ? null : (
        <Txt variant="small" color="inkSoft">
          {note}
        </Txt>
      )}
      {children}
    </View>
  );
}

export function ErrorText({ children }: { readonly children: string | undefined }) {
  if (children === undefined) return null;
  return (
    <Txt variant="small" color="pen" accessibilityLiveRegion="polite" style={styles.error}>
      {children}
    </Txt>
  );
}

interface FieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onBlur?: () => void;
  readonly placeholder?: string;
  readonly error?: string;
  readonly keyboardType?: KeyboardTypeOptions;
  readonly testID?: string;
}

export function Field({ label, value, onChange, onBlur, error, ...input }: FieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Txt variant="small">{label}</Txt>
      <TextInput
        accessibilityLabel={error === undefined ? label : `${label}. ${error}`}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        placeholderTextColor={theme.inkSoft}
        style={[
          styles.input,
          textStyles.body,
          {
            fontFamily: FONT_FAMILY,
            color: theme.ink,
            backgroundColor: theme.raised,
            borderColor: error === undefined ? theme.boxLine : theme.pen,
          },
        ]}
        {...input}
      />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

interface PickerProps {
  readonly label: string;
  readonly text: string;
  readonly onPress: () => void;
}

function PickerButton({ label, text, onPress }: PickerProps) {
  const theme = useTheme();
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${text}. Change`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.picker,
        { backgroundColor: theme.raised, borderColor: theme.boxLine, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Txt>{text}</Txt>
    </Touchable>
  );
}

export function DateButton({
  label,
  value,
  fallback,
  onChange,
  min,
  max,
}: {
  readonly label: string;
  readonly value: LocalDate | null;
  /** Where the calendar opens when no date is set. */
  readonly fallback: LocalDate;
  readonly onChange: (date: LocalDate) => void;
  readonly min?: LocalDate;
  readonly max?: LocalDate;
}) {
  const open = () =>
    DateTimePickerAndroid.open({
      mode: 'date',
      value: toMoment(value ?? fallback, 12 * 60),
      minimumDate: min && toMoment(min, 0),
      maximumDate: max && toMoment(max, 23 * 60),
      onValueChange: (_event, picked) => onChange(localDateOf(picked)),
    });
  return (
    <View style={styles.field}>
      <Txt variant="small">{label}</Txt>
      <PickerButton
        label={label}
        text={value === null ? 'Not set' : formatWithYear(value)}
        onPress={open}
      />
    </View>
  );
}

export function TimeButton({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly onChange: (minutes: number) => void;
}) {
  const open = () =>
    DateTimePickerAndroid.open({
      mode: 'time',
      value: new Date(2026, 0, 1, Math.floor(value / 60), value % 60),
      onValueChange: (_event, picked) => onChange(minuteOfDay(picked)),
    });
  return <PickerButton label={label} text={formatTime(value)} onPress={open} />;
}

export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly onChange: (value: number) => void;
}) {
  return (
    <View style={styles.stepper}>
      <Txt variant="small" style={styles.stepperLabel}>
        {label} {value}
      </Txt>
      <Button
        label="−"
        accessibilityLabel={`${label} ${value - 1}`}
        disabled={value <= min}
        onPress={() => onChange(value - 1)}
        style={styles.step}
      />
      <Button
        label="+"
        accessibilityLabel={`${label} ${value + 1}`}
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
        style={styles.step}
      />
    </View>
  );
}

/** One choice from a short list. */
export function Choices<T extends string | number>({
  options,
  value,
  onChange,
}: {
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly value: T | null;
  readonly onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.choices} accessibilityRole="radiogroup">
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <Touchable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            onPress={() => onChange(option.value)}
            style={[
              styles.choice,
              { borderColor: theme.boxLine },
              checked && { backgroundColor: theme.ink, borderColor: theme.ink },
            ]}
          >
            <Txt variant={checked ? 'strong' : 'body'} color={checked ? 'onInk' : 'ink'}>
              {option.label}
            </Txt>
          </Touchable>
        );
      })}
    </View>
  );
}

const box = {
  minHeight: size.touch,
  borderWidth: 1,
  borderRadius: size.radius,
  paddingHorizontal: space.md,
} as const;

const styles = StyleSheet.create({
  section: { borderTopWidth: 1, paddingVertical: space.lg, gap: space.md },
  field: { gap: space.xs, flexGrow: 1, flexBasis: 130 },
  input: { ...box, paddingVertical: space.sm },
  error: { fontWeight: '500' },
  picker: { ...box, justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepperLabel: { flexShrink: 1 },
  step: { width: size.touch },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: { ...box, justifyContent: 'center' },
});
