import { supabase } from '@/lib/supabase';

export const HABIT_NAME_MAX_LENGTH = 50;

const COMPLETIONS_PAGE_SIZE = 1000;
const UNIQUE_VIOLATION = '23505';
const habitColumns = 'id, user_id, name, start_date, created_at';

export type HabitRow = {
  id: string;
  user_id: string;
  name: string;
  start_date: string;
  created_at: string;
};

export type HabitCompletionRow = {
  id: string;
  habit_id: string;
  completed_on: string;
};

export async function fetchHabits(userId: string) {
  const { data, error } = await supabase
    .from('habits')
    .select(habitColumns)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .returns<HabitRow[]>();

  if (error) {
    throw error;
  }

  return data ?? [];
}

// Each page starts after the last id of the previous one, so rows added or
// removed while loading cannot make other rows repeat or go missing. It stops
// on an empty page because the server may cap pages below the requested size.
export async function fetchHabitCompletions(userId: string) {
  const completions: HabitCompletionRow[] = [];

  while (true) {
    let query = supabase
      .from('habit_completions')
      .select('id, habit_id, completed_on')
      .eq('user_id', userId);

    const lastCompletion = completions[completions.length - 1];

    if (lastCompletion) {
      query = query.gt('id', lastCompletion.id);
    }

    const { data, error } = await query
      .order('id', { ascending: true })
      .limit(COMPLETIONS_PAGE_SIZE)
      .returns<HabitCompletionRow[]>();

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      return completions;
    }

    completions.push(...data);
  }
}

export async function createHabit(
  userId: string,
  name: string,
  startDate: string
) {
  const { data, error } = await supabase
    .from('habits')
    .insert({ user_id: userId, name, start_date: startDate })
    .select(habitColumns)
    .single<HabitRow>();

  if (error) {
    throw error;
  }

  return data;
}

export async function renameHabit(userId: string, habitId: string, name: string) {
  const { data, error } = await supabase
    .from('habits')
    .update({ name })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select(habitColumns)
    .single<HabitRow>();

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteHabit(userId: string, habitId: string) {
  const { error } = await supabase
    .from('habits')
    .delete()
    .eq('id', habitId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

export async function saveHabitCompletion(
  userId: string,
  habitId: string,
  dateKey: string,
  isDone: boolean
) {
  if (isDone) {
    const { error } = await supabase
      .from('habit_completions')
      .insert({ user_id: userId, habit_id: habitId, completed_on: dateKey });

    // Already marked done, for example from another device.
    if (error && error.code !== UNIQUE_VIOLATION) {
      throw error;
    }

    return;
  }

  const { error } = await supabase
    .from('habit_completions')
    .delete()
    .eq('habit_id', habitId)
    .eq('user_id', userId)
    .eq('completed_on', dateKey);

  if (error) {
    throw error;
  }
}
