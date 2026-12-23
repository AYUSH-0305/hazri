import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Touchable } from './touchable';
import { Txt } from './txt';

interface Props {
  readonly label: string;
  readonly onPress: () => void;
  /** `solid` is the main action, `outline` a lesser one, `plain` is text only. */
  readonly kind?: 'solid' | 'outline' | 'plain';
  /** Red ink, for absent marks and deleting. */
  readonly danger?: boolean;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  kind = 'outline',
  danger = false,
  disabled = false,
  accessibilityLabel = label,
  testID,
  style,
}: Props) {
  const theme = useTheme();
  const ink = danger ? 'pen' : 'ink';
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        kind === 'solid' && { backgroundColor: theme[ink], borderColor: theme[ink] },
        kind === 'outline' && { borderColor: danger ? theme.pen : theme.boxLine },
        kind === 'plain' && styles.plain,
        { opacity: disabled ? 0.5 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Txt
        variant="strong"
        color={kind === 'solid' ? (danger ? 'onPen' : 'onInk') : ink}
        style={kind === 'plain' ? styles.underlined : styles.label}
      >
        {label}
      </Txt>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.touch,
    borderRadius: size.radius,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plain: { paddingHorizontal: 0, alignSelf: 'flex-start' },
  label: { textAlign: 'center' },
  underlined: { textDecorationLine: 'underline' },
});
