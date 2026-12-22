import { useColorScheme, useWindowDimensions } from 'react-native';

import { palettes, type Palette } from './tokens';

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? palettes.dark : palettes.light;
}

/** True when a docked calendar would leave little room for anything else. */
export function useShortScreen(): boolean {
  return useWindowDimensions().height < 740;
}

/** True when the phone's font setting is big enough that side-by-side layouts stop fitting. */
export function useLargeText(): boolean {
  return useWindowDimensions().fontScale > 1.3;
}
