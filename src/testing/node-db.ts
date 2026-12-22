import type { DatabaseSync } from 'node:sqlite';

import type { Db } from '@/data/db';
import { migrate } from '@/data/migrations';
import { replaceAll } from '@/data/repository';
import type { AppData } from '@/domain/types';

/** Runs the app's SQL on Node's built-in SQLite, in memory. */
export function openTestDb(): Db {
  // Jest's module system doesn't know node:sqlite, so ask Node for it directly.
  const { DatabaseSync: Database } = process.getBuiltinModule('node:sqlite');
  const raw: DatabaseSync = new Database(':memory:');
  return {
    exec: async (sql) => raw.exec(sql),
    run: async (sql, params = []) => ({
      lastInsertRowId: Number(raw.prepare(sql).run(...params).lastInsertRowid),
    }),
    // Node returns rows without a prototype. Copying gives plain objects, as expo-sqlite does.
    all: async <Row>(sql: string, params: readonly (string | number | null)[] = []) =>
      raw
        .prepare(sql)
        .all(...params)
        .map((row) => ({ ...row }) as Row),
    transaction: async (work) => {
      raw.exec('BEGIN');
      try {
        await work();
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

export async function seededDb(data: AppData | null): Promise<Db> {
  const db = openTestDb();
  await migrate(db);
  if (data) await replaceAll(db, data);
  return db;
}
