import { configure, render } from '@testing-library/react-native';
import type { ComponentType } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Db } from '@/data/db';
import type { AppData } from '@/domain/types';
import { AppDataProvider } from '@/state/app-data';

import { appData, d, slot, subject } from './factories';
import { seededDb } from './node-db';
import { setParams } from './router-stub';

// The first render compiles the whole app, which can take a while on a busy machine.
configure({ asyncUtilTimeout: 10_000 });

const safeArea = {
  frame: { x: 0, y: 0, width: 411, height: 914 },
  insets: { top: 24, bottom: 24, left: 0, right: 0 },
};

/** Shows one screen on top of the real state and SQL. */
export async function renderScreen(
  Screen: ComponentType,
  data: AppData | null,
  params: Record<string, string> = {},
): Promise<Db> {
  const db = await seededDb(data);
  setParams(params);
  const open = async () => db;
  await render(
    <SafeAreaProvider initialMetrics={safeArea}>
      <AppDataProvider open={open} renderError={(message) => <Text>{message}</Text>}>
        <Screen />
      </AppDataProvider>
    </SafeAreaProvider>,
  );
  return db;
}

/** Wednesday: OS at 9 am on 26 of 32, DBMS lab at 11 am on 10 of 15. */
export const wednesday = appData({
  subjects: [
    subject({ openingHeld: 32, openingAttended: 26, countFrom: d('2026-12-23') }),
    subject({
      id: 2,
      name: 'DBMS',
      openingHeld: 15,
      openingAttended: 10,
      countFrom: d('2026-12-23'),
    }),
  ],
  slots: [
    slot({ weekday: 3 }),
    slot({ id: 2, subjectId: 2, weekday: 3, startMin: 660, endMin: 720 }),
  ],
});
