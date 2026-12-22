import { appData, d, defaultSettings, slot, subject } from '@/testing/factories';

import { openRegister } from './schedule';
import { semesterWarning, standingFor } from './standing';

const at = (attended: number, held: number, over = {}, target: number | null = null) =>
  standingFor(appData(over), subject({ target }), { attended, held });

describe('the sentence', () => {
  it.each([
    [27, 33, null, 'safe', 'You can miss 3 more'],
    [3, 4, null, 'edge', "You can't miss the next class"],
    [10, 15, null, 'below', 'Attend the next 5 to reach 75%'],
    [2, 3, null, 'below', 'Attend the next class to reach 75%'],
    [0, 0, null, 'none', 'No classes counted yet'],
    [7, 8, 100, 'below', '100% is out of reach, because a class has been missed'],
  ] as const)('for %d of %d (target %s)', (attended, held, target, tone, sentence) => {
    expect(at(attended, held, {}, target)).toMatchObject({ tone, sentence });
  });

  it('counts in labs when every class of the subject is a lab', () => {
    const slots = [slot({ weight: 2 })];
    expect(at(27, 33, { slots }).sentence).toBe('You can miss 1 more');
    expect(at(10, 15, { slots }).sentence).toBe('Attend the next 3 to reach 75%');
  });

  it('says how it counts when a subject mixes lectures and labs', () => {
    const slots = [slot(), slot({ id: 2, weight: 2 })];
    expect(at(27, 33, { slots }).sentence).toBe('You can miss 3 more, counting a lab as 2');
    expect(at(10, 15, { slots: [...slots, slot({ id: 3, weight: 3 })] }).sentence).toBe(
      'Attend the next 5 to reach 75%, counting longer classes as more than one',
    );
  });
});

describe('semesterWarning', () => {
  const today = d('2026-12-07');
  const register = openRegister(
    appData({ settings: { ...defaultSettings, semesterEnd: d('2026-12-28') } }),
  );

  it('warns when the classes left are not enough', () => {
    expect(semesterWarning(register, subject(), { attended: 10, held: 15 }, today)).toBe(
      'Attending every class until 28 Dec gets you to 73.6%, not 75%.',
    );
  });

  it('is silent when they are enough, when already on target, or with no end date', () => {
    expect(semesterWarning(register, subject(), { attended: 2, held: 3 }, today)).toBeNull();
    expect(semesterWarning(register, subject(), { attended: 3, held: 4 }, today)).toBeNull();
    const open = openRegister(appData());
    expect(semesterWarning(open, subject(), { attended: 1, held: 9 }, today)).toBeNull();
  });
});
