export type SqlValue = string | number | null;

/**
 * The little of SQLite this app needs. On the phone it is expo-sqlite. In tests it is Node's
 * built-in SQLite, so the same SQL runs for real in both.
 */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: readonly SqlValue[]): Promise<{ lastInsertRowId: number }>;
  all<Row>(sql: string, params?: readonly SqlValue[]): Promise<Row[]>;
  /** Rolls back everything inside if `work` throws. Must not be nested. */
  transaction(work: () => Promise<void>): Promise<void>;
}
