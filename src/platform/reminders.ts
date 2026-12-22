import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';

import type { Reminder } from '@/domain/reminders';

const CHANNEL = 'class-reminder';

/** Asks for permission if needed. Resolves to false when the student has said no. */
export async function allowReminders(): Promise<boolean> {
  // Android 13 only shows the permission prompt once a channel exists.
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'After the last class',
    importance: AndroidImportance.DEFAULT,
  });
  const current = await Notifications.getPermissionsAsync();
  return current.granted || (await Notifications.requestPermissionsAsync()).granted;
}

/** Replaces every scheduled reminder with the given ones. */
export async function scheduleReminders(reminders: readonly Reminder[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const { at, unmarked } of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Mark your attendance',
        body: unmarked === 1 ? '1 class to mark today' : `${unmarked} classes to mark today`,
      },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
}
