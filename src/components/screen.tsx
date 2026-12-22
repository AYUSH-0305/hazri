import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Txt } from './txt';

interface Props {
  /** Tab screens show their own title. Pushed screens have one in the header bar. */
  readonly title?: string;
  readonly children: ReactNode;
}

/** A scrolling page with the usual gutter. */
export function Screen({ title, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.page, { backgroundColor: theme.page, paddingTop: title ? insets.top : 0 }]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: space.xxl + (title === undefined ? insets.bottom : 0),
        }}
      >
        {title === undefined ? null : (
          <Txt variant="title" accessibilityRole="header" style={styles.title}>
            {title}
          </Txt>
        )}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Gutter({ children }: { readonly children: ReactNode }) {
  return <View style={styles.gutter}>{children}</View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  title: { paddingHorizontal: size.gutter, paddingTop: space.lg, paddingBottom: space.md },
  gutter: { paddingHorizontal: size.gutter, gap: space.md },
});
