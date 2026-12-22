import Svg, { Path } from 'react-native-svg';

/** Drawn for this app with the same square-ended pen, on a 24-unit grid. */
const PATHS = {
  // A register line with a tick.
  today: 'M3 5h18M3 19h18M7 12l3.5 3.5L17 9',
  // Rows with a margin line.
  subjects: 'M3 5h18M3 12h18M3 19h18M8 3v18',
  // A calendar with one day crossed out.
  planner: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M10 13l4 4M14 13l-4 4',
  // Two rulers with their stops.
  settings: 'M3 8h18M3 16h18M9 5v6M15 13v6',
  back: 'M15 5l-7 7 7 7',
  forward: 'M9 5l7 7-7 7',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, color }: { readonly name: IconName; readonly color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d={PATHS[name]} fill="none" stroke={color} strokeWidth={2} />
    </Svg>
  );
}
