import { useColorScheme, useWindowDimensions } from 'react-native';

import { palettes, type Palette } from './tokens';

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? palettes.dark : palettes.light;
}

/** True when the phone's font setting is big enough that side-by-side layouts stop fitting. */
export function useLargeText(): boolean {
  return useWindowDimensions().fontScale > 1.3;
}
