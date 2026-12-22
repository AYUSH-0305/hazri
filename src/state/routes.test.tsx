import '@/testing/native-mocks';

import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { openDatabase } from '@/platform/open-database';
import { fixClock } from '@/testing/clock';
import { seededDb } from '@/testing/node-db';

fixClock();

// The first render compiles the whole app and Expo Router.
jest.setTimeout(180_000);

it('goes from an empty app to a marked class through the real routes', async () => {
  jest.mocked(openDatabase).mockResolvedValue(await seededDb(null));
  await renderRouter('./src/app');

  await fireEvent.press(await screen.findByRole('button', { name: 'Add a subject' }));
  await fireEvent.changeText(await screen.findByTestId('subject-name'), 'DBMS');
  await fireEvent.press(screen.getByRole('button', { name: 'Add a class on Wednesday' }));
  await fireEvent.press(screen.getByTestId('save-subject'));

  expect(await screen.findByText('0 of 1 marked')).toBeTruthy();
  expect(screen).toHavePathname('/');
  await fireEvent.press(screen.getByTestId('dock-present'));
  expect(await screen.findByText('1 of 1 marked')).toBeTruthy();
});
