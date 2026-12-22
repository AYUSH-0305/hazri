import '@/testing/native-mocks';
import '@/testing/router-stub';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { loadAll } from '@/data/repository';

import { fixClock } from '@/testing/clock';
import { renderScreen } from '@/testing/render-screen';

import { SubjectFormScreen } from './subject-form';

fixClock();

describe('Subject form', () => {
  it('explains what is wrong and saves nothing', async () => {
    const db = await renderScreen(SubjectFormScreen, null);
    await fireEvent.changeText(await screen.findByLabelText('Classes attended'), '5');
    await fireEvent.press(screen.getByTestId('save-subject'));
    expect(await screen.findByText('Enter a name')).toBeTruthy();
    expect(screen.getByText("This can't be more than classes held")).toBeTruthy();
    expect((await loadAll(db)).subjects).toEqual([]);
  });

  it('saves a subject with its days, copying the time from the last one', async () => {
    const db = await renderScreen(SubjectFormScreen, null);
    await fireEvent.changeText(await screen.findByTestId('subject-name'), 'Physics lab');
    await fireEvent.press(screen.getByRole('button', { name: 'Add a class on Monday' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Counts as 2' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add a class on Friday' }));
    await fireEvent.press(screen.getByTestId('save-subject'));
    await waitFor(async () =>
      expect(await loadAll(db)).toMatchObject({
        subjects: [{ name: 'Physics lab', target: null, countFrom: '2026-12-23' }],
        slots: [
          { weekday: 1, weight: 2, startMin: 540 },
          { weekday: 5, weight: 2, startMin: 540 },
        ],
      }),
    );
  });
});
