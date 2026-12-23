import { fireEvent, render, screen } from '@testing-library/react-native';

import { Touchable } from './touchable';

it('shows a ring only while it has keyboard focus', async () => {
  await render(<Touchable accessibilityRole="button" accessibilityLabel="Mark" />);
  const button = screen.getByRole('button', { name: 'Mark' });
  expect(button).not.toHaveStyle({ outlineWidth: 3 });
  await fireEvent(button, 'focus', {});
  expect(button).toHaveStyle({ outlineWidth: 3 });
  await fireEvent(button, 'blur', {});
  expect(button).not.toHaveStyle({ outlineWidth: 3 });
});
