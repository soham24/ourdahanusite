-- The base Buy Together schema is already a historical migration; never edit it.
-- Claim individual notification attempts so two admins clicking simultaneously
-- cannot send the same person two emails.
alter table public.buy_together_members
  add column notification_claimed_at timestamptz;

create index idx_buy_together_members_notification_queue
  on public.buy_together_members (group_id, notified_at, notification_claimed_at);

-- Count all participants in one query without PostgREST's default 1,000-row
-- response limit silently undercounting groups on the public board.
create function public.buy_together_member_counts(group_ids uuid[])
returns table(group_id uuid, member_count bigint)
language sql stable security definer
set search_path = ''
as $$
  select m.group_id, count(*)::bigint
  from public.buy_together_members m
  where m.group_id = any(group_ids)
  group by m.group_id
$$;

revoke all on function public.buy_together_member_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.buy_together_member_counts(uuid[]) to service_role;
