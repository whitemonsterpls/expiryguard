-- ExpiryGuard: схема базы данных
-- Выполнить целиком в Supabase → SQL Editor → New query

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) not null,
  name text not null default 'My Workspace',
  plan text not null default 'free', -- free | pro | team
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz default now()
);

create table public.tracked_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) not null,
  type text not null, -- 'domain' | 'ssl' | 'subscription' | 'contract' | 'license'
  name text not null,
  expires_at date not null,
  auto_tracked boolean default false,
  last_checked_at timestamptz,
  notes text,
  created_at timestamptz default now()
);

create table public.notification_channels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) not null,
  type text not null, -- 'email' | 'telegram' | 'slack'
  target text not null,
  is_active boolean default true
);

create table public.notification_log (
  id uuid primary key default gen_random_uuid(),
  tracked_item_id uuid references public.tracked_items(id) not null,
  days_before int not null,
  sent_at timestamptz default now(),
  unique(tracked_item_id, days_before)
);

-- Row Level Security: каждый видит только свои данные

alter table public.workspaces enable row level security;
alter table public.tracked_items enable row level security;
alter table public.notification_channels enable row level security;

create policy "Users manage own workspaces"
  on public.workspaces for all
  using (owner_id = auth.uid());

create policy "Users manage own tracked items"
  on public.tracked_items for all
  using (
    workspace_id in (select id from public.workspaces where owner_id = auth.uid())
  );

create policy "Users manage own notification channels"
  on public.notification_channels for all
  using (
    workspace_id in (select id from public.workspaces where owner_id = auth.uid())
  );

-- notification_log читает/пишет только сервисный ключ (используется в cron),
-- поэтому RLS для него не нужен — обычные пользователи к нему не обращаются напрямую.
