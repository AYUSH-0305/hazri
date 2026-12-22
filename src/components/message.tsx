import { StyleSheet, View } from 'react-native';

import { space } from '@/theme/tokens';

import { Button } from './button';
import { Txt } from './txt';

interface Props {
  readonly title: string;
  readonly body: string;
  readonly action?: { readonly label: string; readonly onPress: () => void };
}

/** Fills an empty or broken screen with what to do next. */
export function Message({ title, body, action }: Props) {
  return (
    <View style={styles.box}>
      <Txt variant="title" accessibilityRole="header">
        {title}
      </Txt>
      <Txt color="inkSoft">{body}</Txt>
      {action ? (
        <Button kind="solid" label={action.label} onPress={action.onPress} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: space.xl, gap: space.sm },
  action: { marginTop: space.md, alignSelf: 'flex-start', paddingHorizontal: space.xl },
});
