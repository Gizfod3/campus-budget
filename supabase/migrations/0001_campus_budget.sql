-- =====================================================================
-- Campus Budget — PostgreSQL schema for Supabase
-- All money values are integer MNT (bigint). Timezone: Asia/Ulaanbaatar.
-- Every table is protected by Row Level Security: a user can only ever
-- read or write rows where user_id = auth.uid().
-- Users themselves live in auth.users (managed by Supabase Auth).
-- =====================================================================

-- Dates are stored as calendar dates already resolved in Asia/Ulaanbaatar by the client.

-- ---------- Profiles --------------------------------------------------
create table if not exists public.profiles (
  id                      uuid primary key references auth.users(id) on delete cascade,
  name                    text not null default '' check (char_length(name) <= 40),
  university              text not null default '' check (char_length(university) <= 80),
  monthly_income_target   bigint not null default 0 check (monthly_income_target >= 0),
  monthly_savings_target  bigint not null default 0 check (monthly_savings_target >= 0),
  income_sources          uuid[] not null default '{}',
  onboarded               boolean not null default false,
  is_demo                 boolean not null default false,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- ---------- User preferences -----------------------------------------
create table if not exists public.user_preferences (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  theme          text not null default 'system' check (theme in ('light','dark','system')),
  hide_balance   boolean not null default false,
  notifications  jsonb not null default '{"budget":true,"rent":true,"recurring":true,"goal":true,"report":true,"unusual":true}',
  minimums       jsonb not null default '{}',   -- { category_id: minimum monthly MNT }
  updated_at     timestamptz not null default now()
);

-- ---------- Categories -----------------------------------------------
-- Built-in categories share fixed UUIDs across users, so the key is (user_id, id).
create table if not exists public.categories (
  user_id     uuid not null references auth.users(id) on delete cascade,
  id          uuid not null,
  type        text not null check (type in ('income','expense')),
  name        text not null check (char_length(name) between 1 and 32),
  icon        text not null,
  color       text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  essential   boolean not null default false,
  is_default  boolean not null default false,
  key         text,
  created_at  timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------- Recurring transactions -----------------------------------
create table if not exists public.recurring_transactions (
  user_id           uuid not null references auth.users(id) on delete cascade,
  id                uuid not null,
  type              text not null check (type in ('income','expense')),
  amount            bigint not null check (amount > 0),
  category_id       uuid not null,
  day_of_month      smallint not null check (day_of_month between 1 and 28),
  description       text not null default '' check (char_length(description) <= 120),
  essential         boolean not null default false,
  start_month       char(7) not null check (start_month ~ '^\d{4}-\d{2}$'),
  active            boolean not null default true,
  -- months already generated; guarantees a rule never produces duplicates
  generated_months  text[] not null default '{}',
  created_at        timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------- Transactions ---------------------------------------------
create table if not exists public.transactions (
  user_id       uuid not null references auth.users(id) on delete cascade,
  id            uuid not null,
  type          text not null check (type in ('income','expense')),
  amount        bigint not null check (amount > 0),
  category_id   uuid not null,
  date          date not null,
  description   text not null default '' check (char_length(description) <= 120),
  essential     boolean not null default false,
  recurring_id  uuid,
  is_demo       boolean not null default false,
  created_at    timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);
-- A recurring rule can create at most one transaction per month.
create unique index if not exists transactions_recurring_month_uniq
  on public.transactions (user_id, recurring_id, (date_trunc('month', date::timestamp)))
  where recurring_id is not null;

-- ---------- Monthly budgets ------------------------------------------
create table if not exists public.monthly_budgets (
  user_id      uuid not null references auth.users(id) on delete cascade,
  id           uuid not null,
  month        char(7) not null check (month ~ '^\d{4}-\d{2}$'),
  category_id  uuid not null,
  amount       bigint not null check (amount >= 0),
  primary key (user_id, id),
  unique (user_id, month, category_id)
);

-- ---------- Savings goals & contributions -----------------------------
create table if not exists public.savings_goals (
  user_id         uuid not null references auth.users(id) on delete cascade,
  id              uuid not null,
  name            text not null check (char_length(name) between 1 and 48),
  target          bigint not null check (target > 0),
  initial_amount  bigint not null default 0 check (initial_amount >= 0),
  target_date     date not null,
  icon            text not null,
  color           text not null,
  created_at      timestamptz not null default now(),
  primary key (user_id, id)
);

-- Transfers into / out of savings. These are NOT expenses and are never
-- included in expense totals (prevents double counting).
create table if not exists public.savings_contributions (
  user_id   uuid not null references auth.users(id) on delete cascade,
  id        uuid not null,
  goal_id   uuid not null,
  amount    bigint not null check (amount <> 0),   -- positive = deposit, negative = withdrawal
  date      date not null,
  note      text not null default '',
  primary key (user_id, id),
  foreign key (user_id, goal_id) references public.savings_goals (user_id, id) on delete cascade
);

-- ---------- Notification state ---------------------------------------
-- Notifications are derived from real financial data on the client; this table
-- stores per-user read / dismissed state keyed by the deterministic notification id.
create table if not exists public.notifications (
  user_id     uuid not null references auth.users(id) on delete cascade,
  id          text not null,
  read        boolean not null default false,
  dismissed   boolean not null default false,
  updated_at  timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------- updated_at triggers --------------------------------------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists prefs_touch on public.user_preferences;
create trigger prefs_touch before update on public.user_preferences for each row execute function public.touch_updated_at();

-- ---------- Row Level Security ---------------------------------------
alter table public.profiles               enable row level security;
alter table public.user_preferences       enable row level security;
alter table public.categories             enable row level security;
alter table public.recurring_transactions enable row level security;
alter table public.transactions           enable row level security;
alter table public.monthly_budgets        enable row level security;
alter table public.savings_goals          enable row level security;
alter table public.savings_contributions  enable row level security;
alter table public.notifications          enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['user_preferences','categories','recurring_transactions','transactions',
                           'monthly_budgets','savings_goals','savings_contributions','notifications']
  loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Anonymous users get nothing.
revoke all on all tables in schema public from anon;

-- ---------- Account deletion -----------------------------------------
-- Lets a signed-in user permanently delete their own account and, via
-- ON DELETE CASCADE, every row of their financial data.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
