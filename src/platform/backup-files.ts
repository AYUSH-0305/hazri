import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { MAX_BACKUP_BYTES } from '@/domain/backup';
import type { LocalDate } from '@/domain/dates';

const MIME = 'application/json';

function fileName(date: LocalDate): string {
  return `hazri-backup-${date}`;
}

/** Lets the student pick a folder on the phone. Resolves to false if they back out. */
export async function saveToFolder(text: string, date: LocalDate): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (isCancel(error)) return false;
    throw error;
  }
  // Android adds the .json ending, and a number if the name is taken.
  await folder.createFile(fileName(date), MIME).write(text);
  return true;
}

export async function shareFile(text: string, date: LocalDate): Promise<void> {
  const file = new File(Paths.cache, `${fileName(date)}.json`);
  await file.write(text);
  await shareAsync(file.uri, { mimeType: MIME, dialogTitle: 'Share backup' });
}

/** Text of the chosen file, or null if the student backs out. */
export async function pickBackupText(): Promise<string | null> {
  // Some file managers label .json files as plain text or unknown, so any type can be picked. The
  // contents are checked afterwards.
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_BACKUP_BYTES) return '';
  return file.text();
}

function isCancel(error: unknown): boolean {
  return error instanceof Error && /cancel/i.test(error.message);
}
