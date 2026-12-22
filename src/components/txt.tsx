import { Text, type TextProps } from 'react-native';

import { FONT_FAMILY, textStyles, type Palette, type TextVariant } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface Props extends TextProps {
  readonly variant?: TextVariant;
  readonly color?: keyof Palette;
}

export function Txt({ variant = 'body', color = 'ink', style, ...rest }: Props) {
  const theme = useTheme();
  return (
    <Text
      style={[{ fontFamily: FONT_FAMILY, color: theme[color] }, textStyles[variant], style]}
      {...rest}
    />
  );
}
