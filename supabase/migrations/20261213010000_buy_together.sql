-- Buy Together: only trusted server actions using the service role read/write.
-- Participants' identity and contact details are never exposed via PostgREST.
create table public.buy_together_groups (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 8 and 120),
  category text not null check (category in ('cars', 'bikes', 'computers', 'electronics', 'appliances', 'home', 'solar', 'other')),
  brand text not null default '' check (char_length(brand) <= 70),
  model text not null default '' check (char_length(model) <= 100),
  details text not null default '' check (char_length(details) <= 600),
  area text not null check (char_length(area) between 2 and 80),
  target_count integer not null default 10 check (target_count between 2 and 100),
  status text not null default 'pending' check (status in ('pending', 'open', 'negotiating', 'closed')),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_buy_together_groups_status_created on public.buy_together_groups (status, created_at desc);
create index idx_buy_together_groups_creator_created on public.buy_together_groups (created_by, created_at desc);

create table public.buy_together_members (
  group_id uuid not null references public.buy_together_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  locality text not null default '' check (char_length(locality) <= 80),
  consent_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  notified_at timestamptz,
  primary key (group_id, user_id),
  constraint buy_together_one_phone_per_group unique (group_id, phone)
);
create index idx_buy_together_members_user on public.buy_together_members (user_id);

alter table public.buy_together_groups enable row level security;
alter table public.buy_together_members enable row level security;
-- Intentional: no public/authenticated RLS policies for either table. The
-- server uses the service-role client after verifying the caller's identity.
revoke all on public.buy_together_groups from anon, authenticated;
revoke all on public.buy_together_members from anon, authenticated;
grant all on public.buy_together_groups to service_role;
grant all on public.buy_together_members to service_role;
