import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { Alert, AppState } from 'react-native';

import type { Db } from '@/data/db';
import { migrate, NewerDatabaseError } from '@/data/migrations';
import { loadAll } from '@/data/repository';
import { localDateOf, type LocalDate } from '@/domain/dates';
import { planReminders } from '@/domain/reminders';
import { openRegister, type Register } from '@/domain/schedule';
import type { AppData } from '@/domain/types';
import { openDatabase } from '@/platform/open-database';
import { scheduleReminders } from '@/platform/reminders';

interface AppDataValue {
  readonly register: Register;
  readonly today: LocalDate;
  /**
   * Runs one write, then reloads. Writes queue up, so fast taps can't overlap. Resolves to false,
   * after telling the student, when the write failed.
   */
  readonly save: (write: (db: Db) => Promise<void>) => Promise<boolean>;
}

const AppDataContext = createContext<AppDataValue | null>(null);

export function useAppData(): AppDataValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider.');
  return value;
}

interface Props extends PropsWithChildren {
  /** Tests pass an in-memory database here. */
  readonly open?: () => Promise<Db>;
  /** Called once, when there is something to show: the app or an error. */
  readonly onReady?: () => void;
  readonly renderError: (message: string) => React.ReactNode;
}

export function AppDataProvider({
  open = openDatabase,
  onReady,
  renderError,
  children,
}: Props): React.ReactNode {
  const [loaded, setLoaded] = useState<{ db: Db; data: AppData } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    const start = async () => {
      const db = await open();
      await migrate(db);
      const data = await loadAll(db);
      if (current) setLoaded({ db, data });
    };
    start().catch((cause: unknown) => {
      if (current) setError(startupMessage(cause));
    });
    return () => {
      current = false;
    };
  }, [open]);

  const ready = loaded !== null || error !== null;
  useEffect(() => {
    if (ready) onReady?.();
  }, [ready, onReady]);

  if (error !== null) return renderError(error);
  if (loaded === null) return null;
  return (
    <LoadedProvider db={loaded.db} initial={loaded.data}>
      {children}
    </LoadedProvider>
  );
}

function LoadedProvider({
  db,
  initial,
  children,
}: PropsWithChildren<{ db: Db; initial: AppData }>) {
  const [data, setData] = useState(initial);
  const today = useToday();
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const save = useCallback(
    (write: (db: Db) => Promise<void>): Promise<boolean> => {
      const job = queue.current.then(async () => {
        try {
          await write(db);
          setData(await loadAll(db));
          return true;
        } catch (cause) {
          console.error(cause);
          Alert.alert("That wasn't saved", 'Your earlier data is safe. Try again.');
          return false;
        }
      });
      queue.current = job;
      return job;
    },
    [db],
  );

  const register = useMemo(() => openRegister(data), [data]);
  useReminders(register, today);

  const value = useMemo(() => ({ register, today, save }), [register, today, save]);
  return <AppDataContext value={value}>{children}</AppDataContext>;
}

/** Today's date, kept right when the app is left open past midnight. */
function useToday(): LocalDate {
  const [today, setToday] = useState(() => localDateOf(new Date()));
  useEffect(() => {
    const check = () => setToday(localDateOf(new Date()));
    const timer = setInterval(check, 60_000);
    const subscription = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return today;
}

/** Keeps the phone's scheduled reminders in step with the timetable and marks. */
function useReminders(register: Register, today: LocalDate): void {
  const queue = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    queue.current = queue.current
      .then(() => scheduleReminders(planReminders(register, new Date())))
      .catch((cause: unknown) => console.warn('Reminders were not scheduled.', cause));
  }, [register, today]);
}

function startupMessage(cause: unknown): string {
  console.error(cause);
  return cause instanceof NewerDatabaseError
    ? 'Your data was saved by a newer version of Hazri. Update the app to open it.'
    : "Hazri couldn't open its data. Nothing has been deleted. Close the app and open it again.";
}
