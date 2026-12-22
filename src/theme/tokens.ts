export interface Palette {
  readonly page: string;
  readonly raised: string;
  readonly rule: string;
  readonly boxLine: string;
  readonly ink: string;
  readonly inkSoft: string;
  readonly onInk: string;
  readonly pen: string;
  readonly onPen: string;
}

/** See DESIGN.md for what each colour is for. */
export const palettes: { readonly light: Palette; readonly dark: Palette } = {
  light: {
    page: '#F7FAFC',
    raised: '#E6EEF6',
    rule: '#B4C7DB',
    boxLine: '#60799A',
    ink: '#15224A',
    inkSoft: '#44557A',
    onInk: '#FFFFFF',
    pen: '#B3142B',
    onPen: '#FFFFFF',
  },
  dark: {
    page: '#131C31',
    raised: '#1E2A45',
    rule: '#3A4A6B',
    boxLine: '#7F93B5',
    ink: '#EDF2FA',
    inkSoft: '#B3C0D8',
    onInk: '#131C31',
    pen: '#FF9A96',
    onPen: '#131C31',
  },
};

export const FONT_FAMILY = 'AnekLatin';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const size = {
  touch: 48,
  action: 56,
  radius: 4,
  gutter: space.lg,
  /** Width of the time column, left of the red margin line. */
  margin: 68,
} as const;

export const textStyles = {
  figure: { fontSize: 44, lineHeight: 48, fontWeight: '700' },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  heading: { fontSize: 19, lineHeight: 26, fontWeight: '500' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  strong: { fontSize: 16, lineHeight: 24, fontWeight: '700' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
} as const;

export type TextVariant = keyof typeof textStyles;
