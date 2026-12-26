import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { KINETIC_COLORS as colors } from '@/components/AuthControls';
import {
  buildHabitMonth,
  canEditHabitDay,
  toLocalDateKey,
} from '@/lib/habit-dates';

const dayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

type HabitCalendarProps = {
  doneDates: ReadonlySet<string>;
  startDate: string;
  todayKey: string;
  isSavingDay: (dateKey: string) => boolean;
  onToggleDay: (dateKey: string, isDone: boolean) => void;
};

export function HabitCalendar({
  doneDates,
  startDate,
  todayKey,
  isSavingDay,
  onToggleDay,
}: HabitCalendarProps) {
  const { width } = useWindowDimensions();
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();

    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const weeks = useMemo(() => buildHabitMonth(visibleMonth), [visibleMonth]);
  const calendarWidth = Math.min(width - 88, 936);
  const cellGap = width < 420 ? 5 : 7;
  const cellSize = Math.max(
    34,
    Math.min(width < 420 ? 43 : 56, (calendarWidth - cellGap * 6) / 7)
  );
  const gridWidth = cellSize * 7 + cellGap * 6;
  const canNavigateNext =
    toLocalDateKey(visibleMonth).slice(0, 7) < todayKey.slice(0, 7);

  const moveMonth = (months: number) => {
    setVisibleMonth(
      (current) => new Date(current.getFullYear(), current.getMonth() + months, 1)
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>MONTHLY PROGRESS</Text>

        <View style={styles.monthControls}>
          <Pressable
            onPress={() => moveMonth(-1)}
            hitSlop={8}
            style={styles.monthButton}
            accessibilityRole="button"
            accessibilityLabel="Previous month">
            <Ionicons name="chevron-back" size={18} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.monthLabel}>
            {visibleMonth
              .toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
              .toUpperCase()}
          </Text>
          <Pressable
            onPress={() => moveMonth(1)}
            disabled={!canNavigateNext}
            hitSlop={8}
            style={[styles.monthButton, !canNavigateNext && styles.monthButtonDisabled]}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: !canNavigateNext }}>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={canNavigateNext ? colors.onSurface : colors.outline}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.panel}>
        <View style={[styles.week, { width: gridWidth, gap: cellGap }]}>
          {dayLabels.map((day) => (
            <Text key={day} style={[styles.weekdayLabel, { width: cellSize }]}>
              {day}
            </Text>
          ))}
        </View>

        <View style={{ width: gridWidth, gap: cellGap }}>
          {weeks.map((week, weekIndex) => (
            <View key={`week-${weekIndex}`} style={[styles.week, { gap: cellGap }]}>
              {week.map((day, dayIndex) => {
                if (!day) {
                  return (
                    <View
                      key={`empty-${dayIndex}`}
                      style={{ width: cellSize, height: cellSize }}
                    />
                  );
                }

                const isDone = doneDates.has(day.dateKey);
                const isOutsideHabit =
                  day.dateKey < startDate || day.dateKey > todayKey;
                const isDisabled =
                  !canEditHabitDay(day.dateKey, startDate, todayKey) ||
                  isSavingDay(day.dateKey);

                return (
                  <Pressable
                    key={day.dateKey}
                    onPress={() => onToggleDay(day.dateKey, !isDone)}
                    disabled={isDisabled}
                    style={[
                      styles.cell,
                      day.dateKey === todayKey && styles.todayCell,
                      isOutsideHabit && styles.outsideCell,
                      {
                        width: cellSize,
                        height: cellSize,
                        backgroundColor: isDone
                          ? colors.primary
                          : colors.surfaceHighest,
                      },
                    ]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isDone, disabled: isDisabled }}
                    accessibilityLabel={`${day.dateKey}, ${isDone ? 'done' : 'not done'}`}>
                    <Text style={[styles.dayText, isDone && styles.doneDayText]}>
                      {day.dayOfMonth}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <Text style={styles.hint}>Tap today or yesterday to update it.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    padding: 16,
    backgroundColor: '#131313',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#292929',
  },
  header: {
    marginBottom: 16,
    gap: 10,
  },
  eyebrow: {
    color: colors.onSurface,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
  },
  monthControls: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
  },
  monthButton: {
    width: 32,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthButtonDisabled: {
    opacity: 0.45,
  },
  monthLabel: {
    minWidth: 128,
    color: colors.onSurface,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  panel: {
    alignItems: 'center',
    gap: 8,
  },
  week: {
    flexDirection: 'row',
  },
  weekdayLabel: {
    color: colors.onSurface,
    fontSize: 8,
    lineHeight: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
  },
  todayCell: {
    borderWidth: 1,
    borderColor: colors.onSurface,
  },
  outsideCell: {
    opacity: 0.38,
  },
  dayText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900',
  },
  doneDayText: {
    color: '#02240f',
  },
  hint: {
    marginTop: 6,
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
});
