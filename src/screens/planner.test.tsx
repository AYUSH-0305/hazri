import '@/testing/native-mocks';
import '@/testing/router-stub';

import { fireEvent, screen } from '@testing-library/react-native';

import { loadAll } from '@/data/repository';
import { fixClock } from '@/testing/clock';
import { renderScreen, wednesday } from '@/testing/render-screen';

import { PlannerScreen } from './planner';

fixClock();

it('Planner shows the cost of a day off and saves nothing', async () => {
  const db = await renderScreen(PlannerScreen, wednesday);
  const before = await loadAll(db);
  await fireEvent.press(await screen.findByTestId('day-2026-12-30'));
  expect(await screen.findByText(/^1 day off\./)).toBeTruthy();
  // OS: attend the 23rd, miss the 30th. 27 of 34 allows 2 more.
  expect(screen.getByText('You can miss 2 more')).toBeTruthy();
  expect(screen.getByText('Misses 1 class. Now 81.2%')).toBeTruthy();
  expect(screen.getByTestId('day-2026-12-22')).toBeDisabled();
  expect(await loadAll(db)).toEqual(before);
});
