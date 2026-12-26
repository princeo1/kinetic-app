import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { KINETIC_COLORS as colors } from '@/components/AuthControls';
import { HabitCalendar } from '@/components/HabitCalendar';
import { HabitFormModal } from '@/components/HabitFormModal';
import {
  HabitScreenLayout,
  HabitsLoadError,
  HabitsLoading,
} from '@/components/HabitScreenParts';
import { useBackTo } from '@/hooks/use-back-to';
import { useTodayKey } from '@/hooks/use-today-key';
import {
  calculateHabitCompletion,
  calculateHabitStreak,
} from '@/lib/habit-dates';
import type { HabitRow } from '@/lib/habits';
import { getDoneDates, useHabits } from '@/providers/HabitsProvider';

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { habits, hasLoaded, loadFailed, refresh } = useHabits();
  const goBack = useBackTo('/habits');
  const habit = habits.find((item) => item.id === id);

  // The list has usually loaded the data already.
  useFocusEffect(
    useCallback(() => {
      if (!hasLoaded) {
        refresh();
      }
    }, [hasLoaded, refresh])
  );

  return (
    <HabitScreenLayout onBack={goBack}>
      {habit ? (
        <HabitDetail habit={habit} onDeleted={goBack} />
      ) : hasLoaded ? (
        <Text style={styles.notFound}>This habit no longer exists.</Text>
      ) : loadFailed ? (
        <HabitsLoadError onRetry={refresh} />
      ) : (
        <HabitsLoading />
      )}
    </HabitScreenLayout>
  );
}

type HabitDetailProps = {
  habit: HabitRow;
  onDeleted: () => void;
};

function HabitDetail({ habit, onDeleted }: HabitDetailProps) {
  const todayKey = useTodayKey();
  const { doneDates, isSavingDay, removeHabit, setDayDone, updateHabitName } =
    useHabits();
  const [isFormVisible, setFormVisible] = useState(false);
  const [isDeleting, setDeleting] = useState(false);
  const habitDates = getDoneDates(doneDates, habit.id);
  const streak = calculateHabitStreak(habitDates, todayKey);
  const completion = calculateHabitCompletion(
    habitDates,
    habit.start_date,
    todayKey
  );

  const confirmDelete = async () => {
    setDeleting(true);

    try {
      await removeHabit(habit.id);
      onDeleted();
    } catch {
      setDeleting(false);
      Alert.alert(
        'Habit Not Deleted',
        'Please check your connection and try again.'
      );
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Habit',
      `Delete "${habit.name}"?\n\nIts history will also be deleted. This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmDelete },
      ]
    );
  };

  return (
    <>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{habit.name}</Text>
        <View style={styles.titleLine} />
      </View>

      <View style={styles.stats}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>CURRENT STREAK</Text>
          <Text style={styles.statValue}>
            {streak} {streak === 1 ? 'DAY' : 'DAYS'}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>COMPLETION</Text>
          <Text style={[styles.statValue, styles.highlightedValue]}>
            {completion}%
          </Text>
        </View>
      </View>

      <HabitCalendar
        doneDates={habitDates}
        startDate={habit.start_date}
        todayKey={todayKey}
        isSavingDay={(dateKey) => isSavingDay(habit.id, dateKey)}
        onToggleDay={(dateKey, isDone) => setDayDone(habit, dateKey, isDone)}
      />

      <View style={styles.actions}>
        <Pressable
          onPress={() => setFormVisible(true)}
          disabled={isDeleting}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          accessibilityRole="button"
          accessibilityLabel="Rename habit"
          accessibilityState={{ disabled: isDeleting }}>
          <Ionicons name="create-outline" size={20} color={colors.onSurface} />
          <Text style={styles.actionText}>RENAME</Text>
        </Pressable>
        <Pressable
          onPress={handleDelete}
          disabled={isDeleting}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          accessibilityRole="button"
          accessibilityLabel="Delete habit"
          accessibilityState={{ disabled: isDeleting, busy: isDeleting }}>
          {isDeleting ? (
            <ActivityIndicator size="small" color="#ff716c" />
          ) : (
            <Ionicons name="trash-outline" size={20} color="#ff716c" />
          )}
          <Text style={[styles.actionText, styles.deleteText]}>
            {isDeleting ? 'DELETING...' : 'DELETE'}
          </Text>
        </Pressable>
      </View>

      <HabitFormModal
        visible={isFormVisible}
        title="RENAME HABIT"
        initialName={habit.name}
        onClose={() => setFormVisible(false)}
        onSave={(name) => updateHabitName(habit.id, name)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  notFound: {
    paddingVertical: 48,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  titleBlock: {
    gap: 9,
  },
  title: {
    color: colors.onSurface,
    fontSize: 28,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  titleLine: {
    width: 64,
    height: 2,
    backgroundColor: colors.primary,
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    gap: 10,
    backgroundColor: '#131313',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#292929',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  statValue: {
    color: colors.onSurface,
    fontSize: 24,
    fontWeight: '900',
  },
  highlightedValue: {
    color: colors.primary,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  action: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.surfaceHigh,
  },
  actionPressed: {
    backgroundColor: colors.surfaceHighest,
  },
  actionText: {
    color: colors.onSurface,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  deleteText: {
    color: '#ff716c',
  },
});
