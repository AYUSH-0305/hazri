import { palettes, type Palette } from './tokens';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

const text: [keyof Palette, keyof Palette][] = [
  ['ink', 'page'],
  ['ink', 'raised'],
  ['inkSoft', 'page'],
  ['inkSoft', 'raised'],
  ['pen', 'page'],
  ['pen', 'raised'],
  ['onInk', 'ink'],
  ['onPen', 'pen'],
];
const controls: [keyof Palette, keyof Palette][] = [
  ['boxLine', 'page'],
  ['boxLine', 'raised'],
];

describe.each(Object.entries(palettes))('%s theme', (_, palette) => {
  it.each(text)('%s on %s is readable (4.5:1)', (front, back) => {
    expect(contrast(palette[front], palette[back])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(controls)('%s on %s is visible (3:1)', (front, back) => {
    expect(contrast(palette[front], palette[back])).toBeGreaterThanOrEqual(3);
  });
});
