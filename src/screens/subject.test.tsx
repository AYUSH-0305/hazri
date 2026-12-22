import '@/testing/native-mocks';
import '@/testing/router-stub';

import { fireEvent, screen } from '@testing-library/react-native';

import { loadAll } from '@/data/repository';
import { d, slot } from '@/testing/factories';
import { fixClock } from '@/testing/clock';
import { renderScreen, wednesday } from '@/testing/render-screen';

import { SubjectScreen } from './subject';

fixClock();

describe('Subject detail', () => {
  it('shows the percentage and sentence, and edits history from the calendar', async () => {
    const [os] = wednesday.subjects;
    const db = await renderScreen(
      SubjectScreen,
      {
        ...wednesday,
        subjects: [{ ...os!, countFrom: d('2026-12-14') }],
        slots: [slot({ weekday: 3 })],
      },
      { id: '1' },
    );
    expect(await screen.findByText('81.2%')).toBeTruthy();
    expect(screen.getByText('You can miss 2 more')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('day-2026-12-16'));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Mark Operating Systems, 9:00 am, absent' }),
    );
    expect(await screen.findByText('78.7%')).toBeTruthy();
    expect((await loadAll(db)).records).toMatchObject([{ date: '2026-12-16', status: 'absent' }]);
  });

  it('copes with a subject that no longer exists', async () => {
    await renderScreen(SubjectScreen, wednesday, { id: '99' });
    expect(await screen.findByText('Subject not found')).toBeTruthy();
  });
});
