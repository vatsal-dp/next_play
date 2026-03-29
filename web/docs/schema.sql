-- NextPlay Task Board schema (without RLS policies)

create extension if not exists pgcrypto;

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date date,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  avatar_color text not null default '#2ea67a',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text not null default '#ff6a2b',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.task_assignees (
  task_id uuid not null references public.tasks(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, member_id)
);

create table if not exists public.task_labels (
  task_id uuid not null references public.tasks(id) on delete cascade,
  label_id uuid not null references public.labels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, label_id)
);

create index if not exists tasks_user_id_idx on public.tasks(user_id);
create index if not exists tasks_status_idx on public.tasks(status);
create index if not exists tasks_due_date_idx on public.tasks(due_date);
create index if not exists team_members_user_id_idx on public.team_members(user_id);
create index if not exists labels_user_id_idx on public.labels(user_id);
create index if not exists task_assignees_user_id_idx on public.task_assignees(user_id);
create index if not exists task_labels_user_id_idx on public.task_labels(user_id);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row
execute function public.handle_updated_at();

drop trigger if exists set_team_members_updated_at on public.team_members;
create trigger set_team_members_updated_at
before update on public.team_members
for each row
execute function public.handle_updated_at();

drop trigger if exists set_labels_updated_at on public.labels;
create trigger set_labels_updated_at
before update on public.labels
for each row
execute function public.handle_updated_at();

alter table public.tasks enable row level security;
alter table public.team_members enable row level security;
alter table public.labels enable row level security;
alter table public.task_assignees enable row level security;
alter table public.task_labels enable row level security;

drop policy if exists tasks_user_policy on public.tasks;
create policy tasks_user_policy
on public.tasks
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists team_members_user_policy on public.team_members;
create policy team_members_user_policy
on public.team_members
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists labels_user_policy on public.labels;
create policy labels_user_policy
on public.labels
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists task_assignees_user_policy on public.task_assignees;
create policy task_assignees_user_policy
on public.task_assignees
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists task_labels_user_policy on public.task_labels;
create policy task_labels_user_policy
on public.task_labels
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
