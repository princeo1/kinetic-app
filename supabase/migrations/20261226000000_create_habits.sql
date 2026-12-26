create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  start_date date not null,
  created_at timestamptz not null default now(),
  constraint habits_name_valid check (
    name = btrim(name) and char_length(name) between 1 and 50
  ),
  -- Lets habit_completions reference a habit and its owner together.
  constraint habits_id_user_id_unique unique (id, user_id)
);

create index habits_user_id_created_at_idx
on public.habits (user_id, created_at, id);

-- A row means the habit was done on that date. No row means not done.
create table public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  completed_on date not null,
  created_at timestamptz not null default now(),
  constraint habit_completions_one_per_habit_per_day unique (habit_id, completed_on),
  -- The habit must belong to the same user as the completion.
  constraint habit_completions_habit_owner_fkey
    foreign key (habit_id, user_id)
    references public.habits (id, user_id)
    on delete cascade
);

create index habit_completions_user_id_id_idx
on public.habit_completions (user_id, id);

alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;

-- Signed-out users get no access. Signed-in users can only edit a habit's
-- name, and completions can be added or removed but never edited.
revoke all on public.habits from anon, authenticated;
revoke all on public.habit_completions from anon, authenticated;

grant select, insert, delete on public.habits to authenticated;
grant update (name) on public.habits to authenticated;
grant select, insert, delete on public.habit_completions to authenticated;

create policy "Users can read their own habits"
on public.habits
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert their own habits"
on public.habits
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own habits"
on public.habits
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own habits"
on public.habits
for delete
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can read their own habit completions"
on public.habit_completions
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert completions for their own habits"
on public.habit_completions
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.habits
    where habits.id = habit_completions.habit_id
      and habits.user_id = (select auth.uid())
      and habit_completions.completed_on >= habits.start_date
  )
);

create policy "Users can delete their own habit completions"
on public.habit_completions
for delete
to authenticated
using ((select auth.uid()) = user_id);
