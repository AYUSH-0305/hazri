import { useState } from 'react';
import { Pressable, type PressableProps } from 'react-native';

import { useTheme } from '@/theme/use-theme';

interface Props extends PressableProps {
  /** `inside` is for controls that touch the screen edge, where a ring outside would be cut off. */
  readonly ring?: 'outside' | 'inside';
}

/** A Pressable with a strong ring for keyboard focus. Android's own highlight is a very pale grey. */
export function Touchable({ ring = 'outside', style, onFocus, onBlur, ...props }: Props) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const outline = {
    outlineWidth: 3,
    outlineColor: theme.ink,
    outlineOffset: ring === 'inside' ? -4 : 2,
  };
  return (
    <Pressable
      {...props}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={(state) => [typeof style === 'function' ? style(state) : style, focused && outline]}
    />
  );
}
