import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  KINETIC_COLORS as colors,
  PrimaryButton,
} from '@/components/AuthControls';
import { HabitFormModal } from '@/components/HabitFormModal';
import {
  HabitScreenLayout,
  HabitsLoadError,
  HabitsLoading,
} from '@/components/HabitScreenParts';
import { useBackTo } from '@/hooks/use-back-to';
import { useTodayKey } from '@/hooks/use-today-key';
import { calculateHabitStreak, canEditHabitDay } from '@/lib/habit-dates';
import type { HabitRow } from '@/lib/habits';
import { getDoneDates, useHabits } from '@/providers/HabitsProvider';

export default function HabitsScreen() {
  const router = useRouter();
  const todayKey = useTodayKey();
  const [isFormVisible, setFormVisible] = useState(false);
  const {
    habits,
    doneDates,
    hasLoaded,
    loadFailed,
    refresh,
    addHabit,
    isSavingDay,
    setDayDone,
  } = useHabits();

  useBackTo('/dashboard');

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  return (
    <HabitScreenLayout>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>HABITS</Text>
        <View style={styles.titleLine} />
      </View>

      {!hasLoaded ? (
        loadFailed ? (
          <HabitsLoadError onRetry={refresh} />
        ) : (
          <HabitsLoading />
        )
      ) : (
        <>
          {loadFailed ? (
            <Text style={styles.notice}>
              Unable to refresh. Showing your last loaded habits.
            </Text>
          ) : null}

          {habits.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="checkbox-outline" size={36} color={colors.outline} />
              <Text style={styles.emptyText}>Create your first habit</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {habits.map((habit) => {
                const habitDates = getDoneDates(doneDates, habit.id);

                return (
                  <HabitListItem
                    key={habit.id}
                    habit={habit}
                    streak={calculateHabitStreak(habitDates, todayKey)}
                    isDone={habitDates.has(todayKey)}
                    isCheckboxDisabled={
                      isSavingDay(habit.id, todayKey) ||
                      !canEditHabitDay(todayKey, habit.start_date, todayKey)
                    }
                    onToggle={(isDone) => setDayDone(habit, todayKey, isDone)}
                    onOpen={() =>
                      router.navigate({
                        pathname: '/habits/[id]',
                        params: { id: habit.id },
                      })
                    }
                  />
                );
              })}
            </View>
          )}

          <PrimaryButton
            label="NEW HABIT"
            icon="add-circle-outline"
            onPress={() => setFormVisible(true)}
          />
        </>
      )}

      <HabitFormModal
        visible={isFormVisible}
        title="NEW HABIT"
        onClose={() => setFormVisible(false)}
        onSave={addHabit}
      />
    </HabitScreenLayout>
  );
}

type HabitListItemProps = {
  habit: HabitRow;
  streak: number;
  isDone: boolean;
  isCheckboxDisabled: boolean;
  onToggle: (isDone: boolean) => void;
  onOpen: () => void;
};

function HabitListItem({
  habit,
  streak,
  isDone,
  isCheckboxDisabled,
  onToggle,
  onOpen,
}: HabitListItemProps) {
  const streakText = `${streak} ${streak === 1 ? 'DAY' : 'DAYS'}`;

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onOpen}
        style={({ pressed }) => [styles.rowMain, pressed && styles.rowPressed]}
        accessibilityRole="button"
        accessibilityLabel={`${habit.name}, current streak ${streakText.toLowerCase()}`}
        accessibilityHint="Opens habit details">
        <Text style={styles.habitName}>{habit.name}</Text>
        <Text style={styles.streak}>CURRENT STREAK: {streakText}</Text>
      </Pressable>

      <Pressable
        onPress={() => onToggle(!isDone)}
        disabled={isCheckboxDisabled}
        style={styles.checkbox}
        accessibilityRole="checkbox"
        accessibilityLabel={`${habit.name}, done today`}
        accessibilityState={{ checked: isDone, disabled: isCheckboxDisabled }}>
        <Ionicons
          name={isDone ? 'checkbox' : 'square-outline'}
          size={28}
          color={isDone ? colors.primary : colors.outline}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  titleBlock: {
    gap: 9,
  },
  title: {
    color: colors.onSurface,
    fontSize: 32,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  titleLine: {
    width: 64,
    height: 2,
    backgroundColor: colors.primary,
  },
  notice: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  empty: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 18,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  list: {
    gap: 12,
  },
  row: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: '#131313',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#292929',
  },
  rowMain: {
    flex: 1,
    paddingVertical: 16,
    paddingLeft: 16,
    justifyContent: 'center',
    gap: 6,
  },
  rowPressed: {
    backgroundColor: colors.surfaceHigh,
  },
  habitName: {
    color: colors.onSurface,
    fontSize: 16,
    fontWeight: '900',
  },
  streak: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  checkbox: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
