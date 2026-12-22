import '@/testing/native-mocks';
import '@/testing/router-stub';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, Text } from 'react-native';

import { NewerDatabaseError } from '@/data/migrations';
import { TodayScreen } from '@/screens/today';
import { fixClock } from '@/testing/clock';
import { renderScreen, wednesday } from '@/testing/render-screen';

import { AppDataProvider } from './app-data';

fixClock();
beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));

it.each([
  [new Error('corrupt'), /Nothing has been deleted/],
  [new NewerDatabaseError(9), /Update the app to open it/],
])('explains why the data could not be opened: %s', async (cause, message) => {
  const onReady = jest.fn();
  const open = () => Promise.reject(cause);
  await render(
    <AppDataProvider open={open} onReady={onReady} renderError={(text) => <Text>{text}</Text>}>
      <Text>Never shown</Text>
    </AppDataProvider>,
  );
  expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.queryByText('Never shown')).toBeNull();
  // Otherwise the splash screen would cover the error.
  expect(onReady).toHaveBeenCalledTimes(1);
});

it('reports a mark that was not saved and keeps the screen as it was', async () => {
  const db = await renderScreen(TodayScreen, wednesday);
  await screen.findByText('0 of 2 marked');
  jest.spyOn(db, 'run').mockRejectedValueOnce(new Error('disk full'));
  await fireEvent.press(screen.getByTestId('dock-present'));
  await waitFor(() =>
    expect(Alert.alert).toHaveBeenCalledWith("That wasn't saved", expect.any(String)),
  );
  expect(screen.getByText('0 of 2 marked')).toBeTruthy();
  expect(screen.queryByText('Undo')).toBeNull();
});
