-- Optional target-reached email. Historical membership and the existing
-- general contact consent do not constitute explicit milestone email opt-in.
-- The existing service-role-only access, RLS and delivery fields remain unchanged.
alter table public.buy_together_members
  add column milestone_email_opt_in boolean not null default false;
