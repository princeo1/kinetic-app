import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';

import { canEditHabitDay, toLocalDateKey } from '@/lib/habit-dates';
import {
  createHabit,
  deleteHabit,
  fetchHabitCompletions,
  fetchHabits,
  type HabitRow,
  renameHabit,
  saveHabitCompletion,
} from '@/lib/habits';
import { useAuthSession } from '@/providers/AuthSessionProvider';

type HabitsState = {
  userId: string | null;
  habits: HabitRow[];
  doneDates: Record<string, ReadonlySet<string>>;
  hasLoaded: boolean;
  loadFailed: boolean;
};

type HabitsContextValue = Omit<HabitsState, 'userId'> & {
  refresh: () => Promise<void>;
  addHabit: (name: string) => Promise<void>;
  updateHabitName: (habitId: string, name: string) => Promise<void>;
  removeHabit: (habitId: string) => Promise<void>;
  isSavingDay: (habitId: string, dateKey: string) => boolean;
  setDayDone: (habit: HabitRow, dateKey: string, isDone: boolean) => Promise<void>;
};

const HabitsContext = createContext<HabitsContextValue | null>(null);
const noDoneDates: ReadonlySet<string> = new Set();

function createEmptyState(userId: string | null): HabitsState {
  return {
    userId,
    habits: [],
    doneDates: {},
    hasLoaded: false,
    loadFailed: false,
  };
}

function withDay(state: HabitsState, habitId: string, dateKey: string, isDone: boolean) {
  const dates = new Set(state.doneDates[habitId]);

  if (isDone) {
    dates.add(dateKey);
  } else {
    dates.delete(dateKey);
  }

  return { ...state, doneDates: { ...state.doneDates, [habitId]: dates } };
}

function toDayId(habitId: string, dateKey: string) {
  return `${habitId}:${dateKey}`;
}

/** Shared by the list and detail screens. Nothing loads until one of them opens. */
export function HabitsProvider({ children }: PropsWithChildren) {
  const { session } = useAuthSession();
  const userId = session?.user.id ?? null;
  const [storedState, setStoredState] = useState(() => createEmptyState(null));
  const [savingDays, setSavingDays] = useState<ReadonlySet<string>>(new Set());
  const savingDaysRef = useRef(new Set<string>());
  const latestRequestRef = useRef(0);
  const changeCountRef = useRef(0);
  const activeChangesRef = useRef(0);

  // Never show one account's habits to another.
  const state = useMemo(
    () => (storedState.userId === userId ? storedState : createEmptyState(userId)),
    [storedState, userId]
  );

  const updateState = useCallback(
    (update: (current: HabitsState) => HabitsState) => {
      setStoredState((current) =>
        current.userId === userId ? update(current) : current
      );
    },
    [userId]
  );

  const runChange = useCallback(async <T,>(change: () => Promise<T>) => {
    changeCountRef.current += 1;
    activeChangesRef.current += 1;

    try {
      return await change();
    } finally {
      changeCountRef.current += 1;
      activeChangesRef.current -= 1;
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) {
      return;
    }

    latestRequestRef.current += 1;
    const request = latestRequestRef.current;
    const changesAtStart = changeCountRef.current;

    setStoredState((current) =>
      current.userId === userId
        ? { ...current, loadFailed: false }
        : createEmptyState(userId)
    );

    try {
      const [habits, completions] = await Promise.all([
        fetchHabits(userId),
        fetchHabitCompletions(userId),
      ]);

      if (request !== latestRequestRef.current) {
        return;
      }

      // These results may predate a change made while they were loading.
      const mayBeOutdated =
        changesAtStart !== changeCountRef.current ||
        activeChangesRef.current > 0;

      const doneDates: Record<string, Set<string>> = {};

      completions.forEach((completion) => {
        doneDates[completion.habit_id] ??= new Set();
        doneDates[completion.habit_id].add(completion.completed_on);
      });

      updateState((current) =>
        current.hasLoaded && mayBeOutdated
          ? current
          : { ...current, habits, doneDates, hasLoaded: true }
      );
    } catch {
      if (request === latestRequestRef.current) {
        updateState((current) => ({ ...current, loadFailed: true }));
      }
    }
  }, [updateState, userId]);

  const addHabit = useCallback(
    async (name: string) => {
      if (!userId) {
        throw new Error('No active user session.');
      }

      const habit = await runChange(() =>
        createHabit(userId, name, toLocalDateKey(new Date()))
      );

      updateState((current) => ({
        ...current,
        habits: [...current.habits, habit],
      }));
    },
    [runChange, updateState, userId]
  );

  const updateHabitName = useCallback(
    async (habitId: string, name: string) => {
      if (!userId) {
        throw new Error('No active user session.');
      }

      const renamed = await runChange(() => renameHabit(userId, habitId, name));

      updateState((current) => ({
        ...current,
        habits: current.habits.map((habit) =>
          habit.id === habitId ? renamed : habit
        ),
      }));
    },
    [runChange, updateState, userId]
  );

  const removeHabit = useCallback(
    async (habitId: string) => {
      if (!userId) {
        throw new Error('No active user session.');
      }

      await runChange(() => deleteHabit(userId, habitId));

      updateState((current) => ({
        ...current,
        habits: current.habits.filter((habit) => habit.id !== habitId),
      }));
    },
    [runChange, updateState, userId]
  );

  const setDayDone = useCallback(
    async (habit: HabitRow, dateKey: string, isDone: boolean) => {
      const dayId = toDayId(habit.id, dateKey);

      if (
        !userId ||
        savingDaysRef.current.has(dayId) ||
        !canEditHabitDay(dateKey, habit.start_date, toLocalDateKey(new Date()))
      ) {
        return;
      }

      // The ref blocks a second tap immediately, before the next render.
      savingDaysRef.current.add(dayId);
      setSavingDays(new Set(savingDaysRef.current));
      updateState((current) => withDay(current, habit.id, dateKey, isDone));

      try {
        await runChange(() =>
          saveHabitCompletion(userId, habit.id, dateKey, isDone)
        );
      } catch {
        updateState((current) => withDay(current, habit.id, dateKey, !isDone));
        Alert.alert('Habit Not Saved', 'Please check your connection and try again.');
      } finally {
        savingDaysRef.current.delete(dayId);
        setSavingDays(new Set(savingDaysRef.current));
      }
    },
    [runChange, updateState, userId]
  );

  const value = useMemo(
    () => ({
      habits: state.habits,
      doneDates: state.doneDates,
      hasLoaded: state.hasLoaded,
      loadFailed: state.loadFailed,
      refresh,
      addHabit,
      updateHabitName,
      removeHabit,
      isSavingDay: (habitId: string, dateKey: string) =>
        savingDays.has(toDayId(habitId, dateKey)),
      setDayDone,
    }),
    [addHabit, refresh, removeHabit, savingDays, setDayDone, state, updateHabitName]
  );

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

export function useHabits() {
  const context = useContext(HabitsContext);

  if (!context) {
    throw new Error('useHabits must be used within HabitsProvider.');
  }

  return context;
}

export function getDoneDates(
  doneDates: Record<string, ReadonlySet<string>>,
  habitId: string
) {
  return doneDates[habitId] ?? noDoneDates;
}
