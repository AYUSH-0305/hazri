import '@/testing/native-mocks';
import '@/testing/router-stub';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { loadAll } from '@/data/repository';
import { d, holiday, slot } from '@/testing/factories';
import { fixClock, NOW } from '@/testing/clock';
import { renderScreen, wednesday } from '@/testing/render-screen';

import { TodayScreen } from './today';

fixClock();

describe('Today', () => {
  it('tells a new student what to do first', async () => {
    await renderScreen(TodayScreen, null);
    expect(await screen.findByText('Start your register')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add a subject' })).toBeTruthy();
  });

  it('marks from the dock, moves to the next class, and undoes', async () => {
    const db = await renderScreen(TodayScreen, wednesday);
    expect(await screen.findByText('0 of 2 marked')).toBeTruthy();
    expect(screen.getByText('Wednesday 23 December')).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Present: Operating Systems, 9:00 am' }),
    );
    expect(await screen.findByText('1 of 2 marked')).toBeTruthy();
    expect(screen.getByText('You can miss 3 more')).toBeTruthy();
    expect(screen.getByText('DBMS, 11:00 am')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('0 of 2 marked')).toBeTruthy();
    expect((await loadAll(db)).records).toEqual([]);
  });

  it('treats a quick second tap as a double tap, not a mark for the next class', async () => {
    const db = await renderScreen(TodayScreen, wednesday);
    await fireEvent.press(await screen.findByTestId('dock-present'));
    await screen.findByText('DBMS, 11:00 am');
    await fireEvent.press(screen.getByTestId('dock-present'));
    expect((await loadAll(db)).records).toHaveLength(1);

    jest.setSystemTime(NOW.getTime() + 1000);
    await fireEvent.press(screen.getByTestId('dock-present'));
    expect(await screen.findByText('2 of 2 marked')).toBeTruthy();
  });

  it('marks any row out of order, and undo restores the mark before', async () => {
    const db = await renderScreen(TodayScreen, wednesday);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Mark DBMS, 11:00 am, absent' }),
    );
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Mark DBMS, 11:00 am, cancelled' }),
    );
    expect(await screen.findByText('Marked DBMS cancelled')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(async () =>
      expect((await loadAll(db)).records).toMatchObject([{ subjectId: 2, status: 'absent' }]),
    );
  });

  it('lets a future class be cancelled but not attended', async () => {
    await renderScreen(TodayScreen, { ...wednesday, slots: [slot({ weekday: 4 })] });
    await fireEvent.press(await screen.findByRole('button', { name: 'Next day' }));
    expect(
      await screen.findByRole('button', { name: /Mark .* present/, disabled: true }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Mark .* cancelled/, disabled: false })).toBeTruthy();
    expect(screen.queryByTestId('dock-present')).toBeNull();
  });

  it('names the holiday and the next class on a free day', async () => {
    await renderScreen(TodayScreen, {
      ...wednesday,
      holidays: [holiday({ startDate: d('2026-12-23'), endDate: d('2026-12-25') })],
    });
    expect(await screen.findByText('Holiday: Winter break')).toBeTruthy();
    expect(
      screen.getByText('Next class: Operating Systems, Wednesday 30 December at 9:00 am.'),
    ).toBeTruthy();
  });

  it('offers to catch up on earlier classes', async () => {
    const [os] = wednesday.subjects;
    await renderScreen(TodayScreen, {
      ...wednesday,
      subjects: [{ ...os!, countFrom: d('2026-12-14') }],
      slots: [slot({ weekday: 3 })],
    });
    await fireEvent.press(await screen.findByRole('button', { name: 'Mark 1 earlier class' }));
    expect(await screen.findByText('Wednesday 16 December')).toBeTruthy();
  });
});
