import '@/testing/native-mocks';

import { fireEvent, screen } from '@testing-library/react-native';

import { fixClock } from '@/testing/clock';
import { d, record } from '@/testing/factories';
import { renderScreen, wednesday } from '@/testing/render-screen';
import { router } from '@/testing/router-stub';

import { SubjectsScreen } from './subjects';
import { TimetableScreen } from './timetable';

fixClock();

const marked = {
  ...wednesday,
  records: [
    record({ id: 1, date: d('2026-12-23') }),
    record({ id: 2, date: d('2026-12-30'), status: 'absent' }),
    record({ id: 3, slotId: null, date: d('2026-12-31'), status: null }),
  ],
};

describe('Subjects', () => {
  it('reads each subject out in full, and opens it', async () => {
    await renderScreen(SubjectsScreen, marked);
    // 26 of 32, then one attended and one missed.
    const row = await screen.findByRole('button', {
      name: 'Operating Systems. 79.4%. You can miss 2 more',
    });
    await fireEvent.press(row);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/subject/[id]', params: { id: 1 } });
  });

  it('shows the latest marks, leaving out classes not marked yet', async () => {
    await renderScreen(SubjectsScreen, marked);
    expect(await screen.findByLabelText('Latest marks: present, absent')).toBeTruthy();
  });

  it('says what to do when there are none', async () => {
    await renderScreen(SubjectsScreen, null);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add a subject' }));
    expect(router.push).toHaveBeenCalledWith('/subject/edit');
  });
});

describe('Timetable', () => {
  it('lists only days with classes, in order, and opens the subject to edit', async () => {
    await renderScreen(TimetableScreen, wednesday);
    expect(await screen.findByText('Wednesday')).toBeTruthy();
    expect(screen.queryByText('Monday')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /DBMS/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/subject/edit', params: { id: 2 } });
  });

  it('explains an empty week', async () => {
    await renderScreen(TimetableScreen, { ...wednesday, slots: [] });
    expect(await screen.findByText('No weekly classes')).toBeTruthy();
  });
});
