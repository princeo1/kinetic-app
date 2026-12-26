// Date keys are local calendar dates in YYYY-MM-DD form, so they sort and
// compare correctly as plain strings.

export type HabitCalendarDay = {
  dateKey: string;
  dayOfMonth: number;
};

const millisecondsPerDay = 24 * 60 * 60 * 1000;

function pad(value: number, length = 2) {
  return String(value).padStart(length, '0');
}

export function toLocalDateKey(date: Date) {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// UTC is used only for arithmetic on date keys. UTC days are always 24 hours,
// so daylight saving changes cannot shift the result.
function toDayNumber(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number);

  return Date.UTC(year, month - 1, day) / millisecondsPerDay;
}

export function addDaysToKey(dateKey: string, days: number) {
  return new Date((toDayNumber(dateKey) + days) * millisecondsPerDay)
    .toISOString()
    .slice(0, 10);
}

export function calculateHabitStreak(
  doneDates: ReadonlySet<string>,
  todayKey: string
) {
  let cursor = doneDates.has(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  let streak = 0;

  while (doneDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  return streak;
}

// Today only counts once it is done, so an unfinished day never lowers the result.
export function calculateHabitCompletion(
  doneDates: ReadonlySet<string>,
  startDate: string,
  todayKey: string
) {
  const lastCountedKey = doneDates.has(todayKey)
    ? todayKey
    : addDaysToKey(todayKey, -1);
  const countedDays = toDayNumber(lastCountedKey) - toDayNumber(startDate) + 1;

  if (countedDays <= 0) {
    return 0;
  }

  const doneDays = [...doneDates].filter(
    (dateKey) => dateKey >= startDate && dateKey <= lastCountedKey
  ).length;

  return Math.round((doneDays / countedDays) * 100);
}

export function canEditHabitDay(
  dateKey: string,
  startDate: string,
  todayKey: string
) {
  return (
    dateKey >= startDate &&
    dateKey <= todayKey &&
    dateKey >= addDaysToKey(todayKey, -1)
  );
}

export function buildHabitMonth(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const mondayOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const cells: (HabitCalendarDay | null)[] = Array.from(
    { length: mondayOffset },
    () => null
  );

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      dateKey: toLocalDateKey(new Date(year, monthIndex, day)),
      dayOfMonth: day,
    });
  }

  return Array.from({ length: Math.ceil(cells.length / 7) }, (_, weekIndex) =>
    cells.slice(weekIndex * 7, weekIndex * 7 + 7)
  );
}
