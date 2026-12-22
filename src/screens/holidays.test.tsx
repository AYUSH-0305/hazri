import '@/testing/native-mocks';
import '@/testing/router-stub';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { loadAll } from '@/data/repository';
import { fixClock } from '@/testing/clock';
import { holiday } from '@/testing/factories';
import { renderScreen, wednesday } from '@/testing/render-screen';

import { HolidaysScreen } from './holidays';

fixClock();

it('adds a named holiday, and asks for a name when there is none', async () => {
  const db = await renderScreen(HolidaysScreen, wednesday);
  await fireEvent.press(await screen.findByRole('button', { name: 'Add holiday' }));
  expect(await screen.findByText('Enter a name')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(/^Name/), ' Christmas ');
  await fireEvent.press(screen.getByRole('button', { name: 'Add holiday' }));
  expect(await screen.findByText('Christmas')).toBeTruthy();
  expect((await loadAll(db)).holidays).toMatchObject([
    { name: 'Christmas', startDate: '2026-12-23', endDate: '2026-12-23' },
  ]);
});

it('removes a holiday', async () => {
  const db = await renderScreen(HolidaysScreen, { ...wednesday, holidays: [holiday()] });
  expect(await screen.findByText('14 Dec 2026 to 20 Dec 2026')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Winter break' }));
  await waitFor(async () => expect((await loadAll(db)).holidays).toEqual([]));
});
