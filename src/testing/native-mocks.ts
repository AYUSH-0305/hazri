/**
 * Replaces the parts of the phone that component tests can't reach. The database is not replaced:
 * tests pass a real in-memory one to AppDataProvider.
 */
jest.mock('@/platform/open-database', () => ({ openDatabase: jest.fn() }));
jest.mock('@/platform/haptics', () => ({ markHaptic: jest.fn() }));
jest.mock('@/platform/reminders', () => ({
  allowReminders: jest.fn(async () => true),
  scheduleReminders: jest.fn(async () => undefined),
}));
jest.mock('@/platform/backup-files', () => ({
  saveToFolder: jest.fn(async () => true),
  shareFile: jest.fn(async () => undefined),
  pickBackupText: jest.fn(async () => null),
}));
jest.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: { open: jest.fn() },
}));

export {};
