import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, View } from 'react-native';

import { Button } from '@/components/button';
import { Choices, DateButton, ErrorText, Field, Section } from '@/components/form';
import { Gutter, Screen } from '@/components/screen';
import { Touchable } from '@/components/touchable';
import { Txt } from '@/components/txt';
import { replaceAll, saveSettings } from '@/data/repository';
import { MAX_TARGET, MIN_TARGET } from '@/domain/attendance';
import { createBackup, parseBackup } from '@/domain/backup';
import { addDays, formatWithYear, localDateOf } from '@/domain/dates';
import { parseWhole, TARGET_ERROR } from '@/domain/subject-form';
import type { Settings } from '@/domain/types';
import { pickBackupText, saveToFolder, shareFile } from '@/platform/backup-files';
import { allowReminders } from '@/platform/reminders';
import { useAppData } from '@/state/app-data';
import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const DELAYS = [
  { value: 0, label: 'Right away' },
  { value: 15, label: '15 min' },
  { value: 60, label: '1 hour' },
];

export function SettingsScreen() {
  return (
    <Screen title="Settings">
      <Gutter>
        <DefaultTarget />
        <Semester />
        <Reminder />
        <Backup />
        <Section title="Privacy">
          <Txt>
            Everything stays on this phone. Hazri has no account and no tracking, and it can&apos;t
            use the internet.
          </Txt>
          <Txt variant="small" color="inkSoft">
            Version {Constants.expoConfig?.version}
          </Txt>
        </Section>
      </Gutter>
    </Screen>
  );
}

function useSettings() {
  const { register, save } = useAppData();
  const { settings } = register.data;
  const change = (part: Partial<Settings>) =>
    void save((db) => saveSettings(db, { ...settings, ...part }));
  return { settings, change };
}

function DefaultTarget() {
  const { settings, change } = useSettings();
  // What is being typed. null shows the saved number, which a restored backup can change.
  const [draft, setDraft] = useState<string | null>(null);
  const isValid = (text: string) => parseWhole(text, MIN_TARGET, MAX_TARGET, null) !== null;
  return (
    <Section title="Required percentage" note="Used by every subject without its own.">
      <Field
        label="Default percentage"
        value={draft ?? String(settings.defaultTarget)}
        onChange={(text) => {
          setDraft(text);
          if (isValid(text)) change({ defaultTarget: Number(text) });
        }}
        onBlur={() => setDraft(null)}
        keyboardType="number-pad"
        error={draft === null || isValid(draft) ? undefined : TARGET_ERROR}
      />
    </Section>
  );
}

function Semester() {
  const router = useRouter();
  const { today } = useAppData();
  const { settings, change } = useSettings();
  const { semesterStart, semesterEnd } = settings;
  return (
    <Section
      title="Semester"
      note="Optional. With an end date, Hazri warns you when a target can't be reached in time."
    >
      <View style={styles.wrap}>
        <DateButton
          label="Starts"
          value={semesterStart}
          fallback={today}
          max={semesterEnd ?? undefined}
          onChange={(date) => change({ semesterStart: date })}
        />
        <DateButton
          label="Ends"
          value={semesterEnd}
          fallback={addDays(today, 90)}
          min={semesterStart ?? undefined}
          onChange={(date) => change({ semesterEnd: date })}
        />
      </View>
      {semesterStart === null && semesterEnd === null ? null : (
        <Button
          kind="plain"
          label="Clear semester dates"
          onPress={() => change({ semesterStart: null, semesterEnd: null })}
        />
      )}
      <Button label="Holidays" onPress={() => router.push('/holidays')} />
    </Section>
  );
}

function Reminder() {
  const theme = useTheme();
  const { settings, change } = useSettings();
  const [refused, setRefused] = useState(false);

  const toggle = async (on: boolean) => {
    if (on && !(await allowReminders())) {
      setRefused(true);
      return;
    }
    setRefused(false);
    change({ reminderOn: on });
  };

  return (
    <Section title="Reminder">
      <Touchable
        accessibilityRole="switch"
        accessibilityState={{ checked: settings.reminderOn }}
        onPress={() => toggle(!settings.reminderOn)}
        testID="reminder"
        style={styles.switchRow}
      >
        <Txt style={styles.words}>Remind me to mark classes after the last one</Txt>
        {/* Only shows the state. The whole row is the control. */}
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
          <Switch
            focusable={false}
            value={settings.reminderOn}
            trackColor={{ true: theme.boxLine, false: theme.rule }}
            // The knob is wider than its track, so it has to stand out from the page too.
            thumbColor={theme.ink}
          />
        </View>
      </Touchable>
      {refused ? (
        <>
          <ErrorText>Notifications are blocked for Hazri. Allow them in phone settings.</ErrorText>
          <Button label="Open phone settings" onPress={() => void Linking.openSettings()} />
        </>
      ) : null}
      {settings.reminderOn ? (
        <Choices
          options={DELAYS}
          value={settings.reminderDelayMin}
          onChange={(reminderDelayMin) => change({ reminderDelayMin })}
        />
      ) : null}
    </Section>
  );
}

function Backup() {
  const { register, today, save } = useAppData();
  const [busy, setBusy] = useState(false);

  const run = async (title: string, work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (cause) {
      console.error(cause);
      Alert.alert(title, 'Your data has not changed. Try again, or pick another place.');
    } finally {
      setBusy(false);
    }
  };

  const saveFile = () =>
    run("The backup wasn't saved", async () => {
      if (await saveToFolder(createBackup(register.data, new Date()), today)) {
        Alert.alert('Backup saved');
      }
    });

  const share = () =>
    run("The backup wasn't shared", () =>
      shareFile(createBackup(register.data, new Date()), today),
    );

  const restore = () =>
    run("The backup couldn't be read", async () => {
      const text = await pickBackupText();
      if (text === null) return;
      const result = parseBackup(text);
      if (!result.ok) {
        Alert.alert("Can't use this file", `${result.message} Your data has not changed.`);
        return;
      }
      const { data } = result;
      const made = formatWithYear(localDateOf(new Date(result.exportedAt)));
      Alert.alert(
        'Replace everything with this backup?',
        `Made on ${made}. It has ${data.subjects.length} subjects and ${data.records.length} marks. What is in the app now will be deleted.`,
        [
          { text: 'Keep current data', style: 'cancel' },
          {
            text: 'Replace',
            style: 'destructive',
            onPress: async () => {
              // On a new phone the reminder still needs permission and its channel.
              const reminderOn = data.settings.reminderOn && (await allowReminders());
              const restored = { ...data, settings: { ...data.settings, reminderOn } };
              if (await save((db) => replaceAll(db, restored))) Alert.alert('Backup restored');
            },
          },
        ],
      );
    });

  return (
    <Section
      title="Backup"
      note="Your data is only on this phone. Save a copy before you change it."
    >
      <Button label="Save backup to a folder" disabled={busy} onPress={saveFile} />
      <Button label="Share backup" disabled={busy} onPress={share} />
      <Button label="Restore a backup" disabled={busy} onPress={restore} />
    </Section>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: size.touch },
  words: { flex: 1 },
});
