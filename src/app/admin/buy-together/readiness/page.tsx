import { connection } from 'next/server'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { requireAdmin } from '@/app/actions/admin'
import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'

export const metadata = { title: 'Buy Together launch readiness', robots: { index: false, follow: false } }

type Check = { label: string; ready: boolean; detail: string }

export default async function BuyTogetherReadinessPage() {
  await connection()
  const client = await createClient()
  await requireAdmin(client)

  const db = createAdminClient()
  const checks: Check[] = [
    {
      label: 'Launch feature flag',
      ready: BUY_TOGETHER_ENABLED,
      detail: BUY_TOGETHER_ENABLED ? 'Enabled in this deployment.' : 'Intentionally off. Enable NEXT_PUBLIC_BUY_TOGETHER_ENABLED=true only after every prerequisite is verified, then redeploy.',
    },
    {
      label: 'Service-role database connection',
      ready: Boolean(db),
      detail: db ? 'Service-role key is configured (value never shown).' : 'Missing Supabase URL or server-only service-role key.',
    },
    {
      label: 'Email provider configuration',
      ready: Boolean(process.env.RESEND_API_KEY),
      detail: process.env.RESEND_API_KEY ? 'Resend API key is present; this does not prove the sender domain is verified or email is delivered.' : 'RESEND_API_KEY is missing. No email can be sent.',
    },
  ]

  if (db) {
    const [groups, members, counts] = await Promise.all([
      db.from('buy_together_groups').select('id', { count: 'exact', head: true }),
      db.from('buy_together_members').select('user_id', { count: 'exact', head: true }),
      db.rpc('buy_together_member_counts', { group_ids: [] }),
    ])
    checks.push({
      label: 'Group migration installed',
      ready: !groups.error,
      detail: groups.error ? 'Group table is not reachable. Apply the documented migration with care.' : 'Group table can be queried.',
    })
    checks.push({
      label: 'Private buyer table installed',
      ready: !members.error,
      detail: members.error ? 'Member table is not reachable.' : 'Member table can be queried by the server.',
    })
    checks.push({
      label: 'Reliability migration installed',
      ready: !counts.error,
      detail: counts.error ? 'Private count RPC is missing; the second migration is not ready.' : 'Private aggregate-count function is accessible to the server.',
    })
  }

  return <div className="mx-auto max-w-3xl space-y-6">
    <div>
      <h1 className="text-3xl font-bold">Buy Together · Launch readiness</h1>
      <p className="mt-2 text-sm text-gray-600">This page can be opened while the public feature is disabled. Only OurDahanu admins can see it. It does not show credentials or private buyer data.</p>
    </div>
    <div className="space-y-3">{checks.map(check => <div key={check.label} className="rounded-xl border bg-white p-4">
      <div className="flex items-center justify-between gap-3"><strong>{check.label}</strong><span className={`rounded-full px-3 py-1 text-xs font-bold ${check.ready ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{check.ready ? 'OK' : 'Needs attention'}</span></div>
      <p className="mt-2 text-sm text-gray-600">{check.detail}</p>
    </div>)}</div>
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
      <strong>Manual release checks remain mandatory</strong>
      <p className="mt-2 leading-6">Verify Vercel custom domain/DNS and HTTPS, Google login across subdomains, verified Resend sender and an actual test email, RLS denial to ordinary users, and a test create/join/approve/leave flow. These cannot be certified from environment-variable presence alone.</p>
      <p className="mt-3">Release instructions: <code>docs/BUY-TOGETHER-PRODUCTION.md</code>.</p>
    </div>
    {BUY_TOGETHER_ENABLED && <Link href="/admin/buy-together" className="inline-block text-sm font-bold text-[var(--od-brand)]">Open Buy Together dashboard →</Link>}
  </div>
}
