/**
 * Stands in for Expo Router in screen tests. Importing the real one takes most of a minute on a slow
 * machine, for every test file. The real routes are covered by src/state/routes.test.tsx.
 */
const mockRouter = { push: jest.fn(), back: jest.fn(), dismissAll: jest.fn() };
export { mockRouter as router };

let mockParams: Record<string, string> = {};
export function setParams(next: Record<string, string>): void {
  mockParams = next;
}

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  Stack: { Screen: () => null },
}));
