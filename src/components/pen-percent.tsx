import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Standing } from '@/domain/standing';
import { useTheme } from '@/theme/use-theme';

import { Txt } from './txt';

// One pen stroke that overshoots where it began, as a circle drawn by hand does.
const RING = 'M58 6 C28 1 3 12 3 27 C3 43 28 51 55 50 C84 49 98 39 97 25 C96 10 70 2 38 8';
const UNDERLINE = 'M4 50 C30 46 62 47 96 49';

interface Props {
  readonly standing: Standing;
  readonly variant?: 'figure' | 'heading';
}

/** The percentage, circled in red when below target and underlined when there is none to spare. */
export function PenPercent({ standing, variant = 'heading' }: Props) {
  const theme = useTheme();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const { tone, percent } = standing;
  const stroke = tone === 'below' ? RING : tone === 'edge' ? UNDERLINE : null;
  return (
    <View
      style={variant === 'figure' ? styles.figure : styles.heading}
      onLayout={({ nativeEvent }) => setBox(nativeEvent.layout)}
    >
      <Txt variant={variant} color={tone === 'none' ? 'inkSoft' : 'ink'}>
        {percent ?? 'New'}
      </Txt>
      {stroke === null || box === null ? null : (
        <Svg
          style={StyleSheet.absoluteFill}
          width={box.width}
          height={box.height}
          viewBox="0 0 100 53"
          preserveAspectRatio="none"
        >
          <Path
            d={stroke}
            fill="none"
            stroke={theme.pen}
            strokeWidth={2.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { alignSelf: 'flex-start', paddingHorizontal: 18, paddingVertical: 10 },
  heading: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7 },
});
