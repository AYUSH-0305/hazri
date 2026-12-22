/** Shared by the forms, the backup validator and the database. */
export const LIMITS = {
  nameLength: 80,
  weight: 10,
  openingCount: 1000,
  reminderDelayMin: 240,
  minuteOfDay: 24 * 60 - 1,
} as const;
