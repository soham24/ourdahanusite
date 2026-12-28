import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { requireAdmin } from '@/app/actions/admin'
import AdminGroupControls from './AdminGroupControls'
import DealerOffersPanel from './DealerOffersPanel'
import { getAdminOffers } from '@/lib/data/buy-together-offers'
import Link from 'next/link'
import { connection } from 'next/server'

type Row = { id: string; title: string; category: string; brand: string; model: string; details: string; area: string; target_count: number; status: string; created_at: string }
type Member = { group_id: string; user_id: string; name: string; phone: string; email: string; locality: string; joined_at: string; notified_at: string | null }

export default async function AdminBuyTogetherPage() {
  if (!BUY_TOGETHER_ENABLED) notFound()
  await connection()
  const client = await createClient()
  await requireAdmin(client)
  const db = createAdminClient()
  if (!db) return <p>Service-role database connection is unavailable.</p>
  const { data: rows, error } = await db.from('buy_together_groups')
    .select('id,title,category,brand,model,details,area,target_count,status,created_at').order('created_at', { ascending: false }).limit(100)
  if (error) return <p>Cannot load buying groups.</p>
  const groups = (rows ?? []) as Row[]
  const ids = groups.map(x => x.id)
  const membersResult = ids.length ? await db.from('buy_together_members')
    .select('group_id,user_id,name,phone,email,locality,joined_at,notified_at').in('group_id', ids) : { data: [], error: null }
  if (membersResult.error) return <p>Cannot load the private buyer list.</p>
  const members = (membersResult.data ?? []) as Member[]
  // Keep the admin dashboard useful on a preview before the additive migration
  // is deployed. In that case, no notification control can send anything.
  const preferences = ids.length ? await db.from('buy_together_members')
    .select('group_id,user_id').in('group_id', ids).eq('milestone_email_opt_in', true) : { data: [], error: null }
  const optedIn = new Set((preferences.data ?? []).map(member => `${member.group_id}/${member.user_id}`))
  const preferencesAvailable = !preferences.error

  const dealerOffers = await getAdminOffers(ids)
  const byGroup = new Map<string, Member[]>()
  for (const m of members) byGroup.set(m.group_id, [...(byGroup.get(m.group_id) ?? []), m])
  return <div className="space-y-6">
    <div><h1 className="text-3xl font-bold">Buy Together · Admin</h1><p className="mt-2 text-sm text-gray-600">Review new buying requests, manage participation, negotiate with dealers and notify each buyer privately.</p></div>
    <div className="grid gap-3 sm:grid-cols-3">
      {[['Pending review', groups.filter(g => g.status === 'pending').length], ['Open groups', groups.filter(g => g.status === 'open').length], ['Negotiating', groups.filter(g => g.status === 'negotiating').length]].map(([label, count]) => <div key={label} className="rounded-xl border bg-white p-4"><p className="text-xs text-gray-500">{label}</p><strong className="text-3xl">{count}</strong></div>)}
    </div>
    {groups.length === 0 && <p className="rounded-xl border bg-white p-8">No buying requests yet.</p>}
    {groups.map(g => {
      const list = byGroup.get(g.id) ?? []
      return <section key={g.id} className="rounded-xl border bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><div className="text-xs font-bold uppercase text-amber-700">{g.category} · {g.status}</div>
            <h2 className="mt-1 text-lg font-bold">{g.title}</h2><p className="text-sm text-gray-500">{g.area} · {list.length} / {g.target_count} interested</p>{(g.brand || g.model) && <p className="mt-1 text-sm font-medium text-gray-700">{[g.brand, g.model].filter(Boolean).join(' · ')}</p>}{g.details && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{g.details}</p>}</div>
          <Link href={`/buy-together/g/${g.id}`} className="text-xs font-bold text-blue-700">View group →</Link>
        </div>
        <AdminGroupControls groupId={g.id} status={g.status} count={list.length} target={g.target_count} unnotified={list.filter(m => !m.notified_at && optedIn.has(`${m.group_id}/${m.user_id}`)).length} preferencesAvailable={preferencesAvailable} />
        <DealerOffersPanel offers={dealerOffers.filter(offer => offer.group_id === g.id)} />
        <details className="mt-4 rounded-lg bg-stone-50 p-3">
          <summary className="cursor-pointer text-sm font-bold">Private buyer list ({list.length}) · admin only</summary>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-xs"><thead><tr className="border-b"><th className="p-2">Name</th><th className="p-2">Phone</th><th className="p-2">Email</th><th className="p-2">Locality</th><th className="p-2">Target email preference</th><th className="p-2">Email submitted</th></tr></thead><tbody>{list.map(m => <tr key={m.user_id} className="border-b"><td className="p-2">{m.name}</td><td className="p-2">{m.phone}</td><td className="p-2">{m.email}</td><td className="p-2">{m.locality || '—'}</td><td className="p-2">{preferencesAvailable ? (optedIn.has(`${m.group_id}/${m.user_id}`) ? 'Opted in' : 'Off') : 'Unavailable'}</td><td className="p-2">{m.notified_at ? 'Yes' : 'No'}</td></tr>)}</tbody></table></div>
        </details>
      </section>
    })}
  </div>
}
