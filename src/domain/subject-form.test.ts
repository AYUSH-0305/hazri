import { d } from '@/testing/factories';

import { checkSubjectForm, type SubjectForm } from './subject-form';

const form: SubjectForm = {
  name: ' DBMS ',
  target: '',
  held: '',
  attended: '',
  countFrom: d('2026-12-23'),
  slots: [{ id: null, weekday: 1, startMin: 540, endMin: 600, weight: 1 }],
};
const errorsFor = (over: Partial<SubjectForm>) => {
  const result = checkSubjectForm({ ...form, ...over });
  return result.ok ? {} : result.errors;
};

it('trims the name and treats blanks as the default target and zero counts', () => {
  expect(checkSubjectForm(form)).toMatchObject({
    ok: true,
    value: { name: 'DBMS', target: null, openingHeld: 0, openingAttended: 0 },
  });
});

it('keeps a target and starting counts', () => {
  expect(checkSubjectForm({ ...form, target: '80', held: '20', attended: '15' })).toMatchObject({
    ok: true,
    value: { target: 80, openingHeld: 20, openingAttended: 15 },
  });
});

it.each<[Partial<SubjectForm>, string]>([
  [{ name: '  ' }, 'name'],
  [{ name: 'x'.repeat(81) }, 'name'],
  [{ target: '0' }, 'target'],
  [{ target: '101' }, 'target'],
  [{ target: '66.67' }, 'target'],
  [{ held: '-1' }, 'held'],
  [{ held: '1001' }, 'held'],
  [{ held: '4', attended: '5' }, 'attended'],
  [{ attended: '1' }, 'attended'],
  [{ slots: [{ id: null, weekday: 1, startMin: 600, endMin: 600, weight: 1 }] }, 'slots'],
])('refuses %j', (over, field) => {
  expect(Object.keys(errorsFor(over))).toEqual([field]);
});
