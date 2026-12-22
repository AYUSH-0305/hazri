import '@/testing/native-mocks';

import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { loadAll } from '@/data/repository';
import { fixClock } from '@/testing/clock';
import { renderScreen, wednesday } from '@/testing/render-screen';
import { router } from '@/testing/router-stub';

import { ExtraClassScreen } from './extra-class';

fixClock();

/** Answers the native dialog that is open. */
const pick = (date: Date) =>
  act(async () => {
    const options = jest.mocked(DateTimePickerAndroid.open).mock.lastCall?.[0];
    options?.onValueChange?.({ nativeEvent: { timestamp: date.getTime(), utcOffset: 0 } }, date);
  });

it('adds an unmarked class for the chosen subject and day', async () => {
  const db = await renderScreen(ExtraClassScreen, wednesday, {
    date: '2026-12-26',
    subjectId: '2',
  });
  expect(await screen.findByRole('radio', { name: 'DBMS', checked: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Counts as 2' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start, 9:00 am. Change' }));
  await pick(new Date(2026, 0, 1, 14, 30));
  await fireEvent.press(screen.getByRole('button', { name: 'Add extra class' }));
  await waitFor(() => expect(router.back).toHaveBeenCalled());
  expect((await loadAll(db)).records).toMatchObject([
    // The end moves with the start, so the class keeps its length.
    { subjectId: 2, date: '2026-12-26', startMin: 870, endMin: 930, weight: 2, status: null },
  ]);
});

it('refuses a class that ends before it starts', async () => {
  const db = await renderScreen(ExtraClassScreen, wednesday);
  await fireEvent.press(await screen.findByRole('button', { name: 'End, 10:00 am. Change' }));
  await pick(new Date(2026, 0, 1, 8, 0));
  await fireEvent.press(screen.getByRole('button', { name: 'Add extra class' }));
  expect(await screen.findByText('The class must end after it starts')).toBeTruthy();
  expect((await loadAll(db)).records).toEqual([]);
});

it('refuses a day covered by the starting counts', async () => {
  const db = await renderScreen(ExtraClassScreen, wednesday, { date: '2026-12-01' });
  await fireEvent.press(await screen.findByRole('button', { name: 'Add extra class' }));
  expect(await screen.findByText('DBMS is tracked from 23 Dec 2026')).toBeTruthy();
  expect((await loadAll(db)).records).toEqual([]);
});
