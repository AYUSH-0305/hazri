import '@/testing/native-mocks';
import '@/testing/router-stub';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { loadAll } from '@/data/repository';
import { createBackup } from '@/domain/backup';
import { pickBackupText, saveToFolder } from '@/platform/backup-files';
import { allowReminders, scheduleReminders } from '@/platform/reminders';
import { appData, subject } from '@/testing/factories';
import { NOW, fixClock } from '@/testing/clock';
import { renderScreen, wednesday } from '@/testing/render-screen';

import { SettingsScreen } from './settings';

fixClock();

describe('Settings', () => {
  it('saves a valid default as it is typed, and drops an invalid one', async () => {
    const db = await renderScreen(SettingsScreen, wednesday);
    const field = await screen.findByLabelText('Default percentage');
    await fireEvent.changeText(field, '80');
    await waitFor(async () => expect((await loadAll(db)).settings.defaultTarget).toBe(80));
    await fireEvent.changeText(field, '800');
    expect(await screen.findByText('Enter a whole number from 1 to 100')).toBeTruthy();
    await fireEvent(field, 'blur');
    expect(await screen.findByDisplayValue('80')).toBeTruthy();
    expect((await loadAll(db)).settings.defaultTarget).toBe(80);
  });

  it('turns a restored reminder off when this phone refuses permission', async () => {
    const incoming = appData({ settings: { ...appData().settings, reminderOn: true } });
    jest.mocked(pickBackupText).mockResolvedValueOnce(createBackup(incoming, NOW));
    jest.mocked(allowReminders).mockResolvedValueOnce(false);
    const db = await renderScreen(SettingsScreen, wednesday);
    await fireEvent.press(await screen.findByRole('button', { name: 'Restore a backup' }));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2];
    buttons?.find((button) => button.text === 'Replace')?.onPress?.();
    await waitFor(async () => {
      const { subjects, settings } = await loadAll(db);
      expect(subjects).toHaveLength(1);
      expect(settings.reminderOn).toBe(false);
    });
  });

  it('keeps the reminder off when permission is refused', async () => {
    jest.mocked(allowReminders).mockResolvedValueOnce(false);
    const db = await renderScreen(SettingsScreen, wednesday);
    await fireEvent.press(await screen.findByRole('switch', { name: /^Remind me/ }));
    expect(await screen.findByText(/Notifications are blocked/)).toBeTruthy();
    expect((await loadAll(db)).settings.reminderOn).toBe(false);
  });

  it('schedules reminders once switched on', async () => {
    await renderScreen(SettingsScreen, wednesday);
    await fireEvent.press(await screen.findByRole('switch', { name: /^Remind me/ }));
    await waitFor(() =>
      expect(jest.mocked(scheduleReminders).mock.lastCall?.[0]).toMatchObject([
        { date: '2026-12-23', unmarked: 2 },
        { date: '2026-12-30', unmarked: 2 },
      ]),
    );
  });

  it('refuses a bad backup and leaves the data alone', async () => {
    jest.mocked(pickBackupText).mockResolvedValueOnce('{"app":"other"}');
    const db = await renderScreen(SettingsScreen, wednesday);
    const before = await loadAll(db);
    await fireEvent.press(await screen.findByRole('button', { name: 'Restore a backup' }));
    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        "Can't use this file",
        'This is not a Hazri backup. Your data has not changed.',
      ),
    );
    expect(await loadAll(db)).toEqual(before);
  });

  it('replaces data only after the student confirms', async () => {
    const incoming = appData({ subjects: [subject({ id: 5, name: 'Chemistry' })], slots: [] });
    jest.mocked(pickBackupText).mockResolvedValueOnce(createBackup(incoming, NOW));
    const db = await renderScreen(SettingsScreen, wednesday);
    await fireEvent.press(await screen.findByRole('button', { name: 'Restore a backup' }));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect((await loadAll(db)).subjects).toHaveLength(2);
    const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2];
    buttons?.find((button) => button.text === 'Replace')?.onPress?.();
    await waitFor(async () => expect(await loadAll(db)).toEqual(incoming));
  });

  it('says so when a backup could not be saved', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.mocked(saveToFolder).mockRejectedValueOnce(new Error('disk full'));
    await renderScreen(SettingsScreen, wednesday);
    await fireEvent.press(await screen.findByRole('button', { name: 'Save backup to a folder' }));
    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith("The backup wasn't saved", expect.any(String)),
    );
  });
});
