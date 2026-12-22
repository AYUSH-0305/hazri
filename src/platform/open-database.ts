import { openDatabaseAsync } from 'expo-sqlite';

import type { Db } from '@/data/db';

export async function openDatabase(): Promise<Db> {
  const raw = await openDatabaseAsync('hazri.db');
  return {
    exec: (sql) => raw.execAsync(sql),
    run: (sql, params = []) => raw.runAsync(sql, [...params]),
    all: <Row>(sql: string, params: readonly (string | number | null)[] = []) =>
      raw.getAllAsync<Row>(sql, [...params]),
    // Not the exclusive variant: that one opens a second connection, where foreign keys are off.
    // The app state runs one write at a time, so nothing else can slip into this transaction.
    transaction: (work) => raw.withTransactionAsync(work),
  };
}
