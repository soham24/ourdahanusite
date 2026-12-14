-- Buy Together quote marketplace: buyer privacy is preserved at the DB boundary.
-- Dealers submit bids with their own authenticated account. Admin reviews each
-- quote before publication, and buyers respond without exposing their identity.

create table public.buy_together_offers (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.buy_together_groups(id) on delete cascade,
  submitted_by uuid not null references auth.users(id) on delete cascade,
  dealer_name text not null check (char_length(dealer_name) between 3 and 120),
  dealer_location text not null check (char_length(dealer_location) between 2 and 100),
  dealer_phone text not null check (dealer_phone ~ '^[6-9][0-9]{9}$'),
  dealer_email text not null check (char_length(dealer_email) between 3 and 254),
  variant text not null check (char_length(variant) between 2 and 160),
  price_inr numeric(12,2) not null check (price_inr >= 100 and price_inr <= 999999999),
  reference_price_inr numeric(12,2) check (reference_price_inr >= price_inr and reference_price_inr <= 999999999),
  inclusions text not null check (char_length(inclusions) between 10 and 1200),
  expires_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  constraint buy_together_one_dealer_quote_per_group unique (group_id, submitted_by),
  constraint buy_together_offer_group_key unique (id,group_id)
);
create index idx_buy_together_offers_group_status on public.buy_together_offers (group_id, status, expires_at);

-- At most one current quote decision per buyer for each group. Responses
-- cannot point to a quote belonging to a different group and are
-- automatically removed if the buyer withdraws participation.
create table public.buy_together_offer_responses (
  group_id uuid not null,
  user_id uuid not null,
  offer_id uuid not null,
  response text not null check (response in ('confirmed','declined')),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id),
  foreign key (group_id,user_id) references public.buy_together_members(group_id,user_id) on delete cascade,
  foreign key (offer_id,group_id) references public.buy_together_offers(id,group_id) on delete cascade
);
create index idx_buy_together_responses_offer on public.buy_together_offer_responses (offer_id,response);

alter table public.buy_together_offers enable row level security;
alter table public.buy_together_offer_responses enable row level security;
-- All reads/writes go through checked Server Actions, NEVER directly from
-- browser/PostgREST. Even the identity and submitted quote remain private
-- until the quote has been explicitly approved.
revoke all on public.buy_together_offers from anon, authenticated;
revoke all on public.buy_together_offer_responses from anon, authenticated;
grant all on public.buy_together_offers to service_role;
grant all on public.buy_together_offer_responses to service_role;
