import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toLocalDateKey } from '@/lib/habit-dates';

/** Today's local date key, updated at midnight and when the app reopens. */
export function useTodayKey() {
  const [todayKey, setTodayKey] = useState(() => toLocalDateKey(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const update = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1
      );

      setTodayKey(toLocalDateKey(now));
      clearTimeout(timer);
      timer = setTimeout(update, nextMidnight.getTime() - now.getTime() + 1000);
    };

    update();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        update();
      }
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return todayKey;
}
