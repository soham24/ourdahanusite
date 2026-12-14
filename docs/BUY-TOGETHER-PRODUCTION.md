# Buy Together: production release checklist

This document covers the feature originally introduced by PR #157.
**Do not enable public registration until the database, domain, OAuth and
email checks are complete.** All purchases are non-binding requests; the
platform takes no deposits.

## Current safety switch

The public app and server actions are disabled unless the deployment was
built with `NEXT_PUBLIC_BUY_TOGETHER_ENABLED=true`. The default is **off**.
The admin-only `/admin/buy-together/readiness` URL reports the presence of
the database schema, service role key and Resend configuration, even when
the feature itself is disabled. Those checks do not verify external DNS or
delivery. The flag is embedded at build time: every change requires a
new Vercel deployment.

## Database: two migrations and a stop condition

The original feature merged to `main` before the hosted database migration
ran; GitHub Actions' "Migrate database" workflow was **skipped**, which is
not proof that the schema is installed. The two migrations are:

1. `20261213010000_buy_together.sql`
2. `20261214010000_buy_together_reliability.sql`

**Do not blindly enable** the migration workflow. OurDahanu has historical
manual migrations with version numbers that do not match this directory.
Read `docs/DATABASE-MIGRATIONS.md` and reconcile remote migration history
with the actual schema first. In particular, do **not** rerun the baseline
or assume the old "repair" commands apply to today's database.

With Supabase credentials held securely outside git:

```bash
npm run db:link -- --project-ref <production-project-ref>
npx --yes supabase@2.120.0 migration list --linked
npx --yes supabase@2.120.0 db diff --linked
npx --yes supabase@2.120.0 db push --dry-run
```

Continue **only if** the diff and migration-history inspection establish
that the proposed database changes are precisely the two Buy Together
migrations, with no baseline replays or destructive changes. Make a database
backup/snapshot and arrange a low-traffic change window. Then apply using
the reviewed `db push` workflow with a production-environment approval.
If the workflow is not configured, use the same reviewed migration process
manually. Never place credentials in a PR, comment or chat.

Confirm with trusted SQL access (not through browser PostgREST):

```sql
select to_regclass('public.buy_together_groups') is not null as groups_exist,
       to_regclass('public.buy_together_members') is not null as members_exist;
select has_table_privilege('anon','public.buy_together_members','select') as anon_can_read,
       has_table_privilege('authenticated','public.buy_together_members','select') as user_can_read;
select has_function_privilege('authenticated',
    'public.buy_together_member_counts(uuid[])','execute') as users_can_call_private_count;
```

All privilege checks above must be **false**. Confirm both tables have RLS
enabled and only server-side service-role actions can read contacts.

## Deployment and services

- Add `buytogether.ourdahanu.in` as a custom domain to the existing
  `ourdahanusite` Vercel project; configure the DNS record Vercel
  provides, and verify domain status plus a valid TLS certificate.
- Confirm the existing OAuth redirect flow works from the new host through
  `ourdahanu.in/login` and back. Authentication cookies must work on
  `.ourdahanu.in`. Test with a real test account on desktop and mobile.
- In production Vercel, confirm `NEXT_PUBLIC_SUPABASE_URL`, the public
  Supabase key, and `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`
  are set correctly. The service-role key must remain server-only.
- Confirm `RESEND_API_KEY` is set and
  `OurDahanu <hello@ourdahanu.in>` is an authorized sender. Send a
  controlled test email to an inbox you own and verify reception.
- Keep `NEXT_PUBLIC_BUY_TOGETHER_ENABLED=false` until the preceding
  checks pass. Set it to `true`, redeploy, and check both
  `https://ourdahanu.in/buy-together` and
  `https://buytogether.ourdahanu.in/`.

## Functional and privacy smoke checks

Use test accounts and test-only groups:

- Anonymous browsing shows only approved groups and public counts;
  joining or creating requires sign-in.
- The creator is counted once; a second account with the same phone
  cannot inflate a group's count.
- A pending group is visible only to its creator and admins.
- The group becomes publicly visible only after admin approval.
- Another signed-in user can join; the count increments exactly once.
- Buyer names, phone numbers and emails are never exposed in public HTML,
  public API responses, search results or to other group participants.
- Leaving removes contact details from that group's membership table.
- Admin can see the full roster, change status, and submit notification
  emails only after the group reaches the target of 10.
- Double-clicking notification requests and retrying after provider errors
  should not produce duplicate email submissions.
- Review the public Privacy Policy and Terms; do not claim guaranteed
  discounts or convey personal contacts to dealers without permission.
- Verify mobile layout, keyboard navigation, canonical URLs and the
  standalone host's /new, /my and /g/:id paths.

## Rollback and monitoring

To disable new registration quickly, set
`NEXT_PUBLIC_BUY_TOGETHER_ENABLED=false` and redeploy.
Do not delete migrations or existing buyer records as a rollback.
Monitor server logs for `[buy-together]` errors, email rejection rates
and 5xx responses; never log participant PII. The notification timestamp
means Resend accepted a request, **not** that it reached the inbox.
Check Resend's delivery reports separately.
