import { connection } from 'next/server'
import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { buildStandaloneLoginHref, getStandaloneSubdomain } from '@/lib/standalone-hosts'

export default async function MyBuyingGroups() {
  if (!BUY_TOGETHER_ENABLED) notFound()
  await connection()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'buytogether.ourdahanu.in'
  if (!user) return <div className="rounded-xl border bg-white p-8 text-center"><h1 className="text-2xl font-bold">My buying groups</h1><a className="od-button-primary mt-5 inline-block px-5 py-3 text-sm" href={buildStandaloneLoginHref(host, getStandaloneSubdomain(host) === 'buytogether' ? '/my' : '/buy-together/my')}>Sign in to see your groups</a></div>
  const db = createAdminClient()
  if (!db) return <p>Buying groups are temporarily unavailable.</p>
  const { data: memberships } = await db.from('buy_together_members').select('group_id').eq('user_id', user.id)
  const ids = (memberships ?? []).map(row => row.group_id)
  const { data: groups } = ids.length ? await db.from('buy_together_groups').select('id,title,status,area,created_at').in('id', ids).order('created_at', { ascending: false }) : { data: [] }
  return <div className="mx-auto max-w-3xl"><h1 className="font-display text-4xl">My buying groups</h1><p className="mt-2 text-sm text-gray-600">Groups where you have registered interest.</p><div className="mt-6 space-y-3">{(groups ?? []).length ? groups?.map(group => <Link key={group.id} href={`/buy-together/g/${group.id}`} className="block rounded-xl border bg-white p-5 hover:border-orange-300"><div className="flex justify-between gap-4"><strong>{group.title}</strong><span className="text-xs font-semibold uppercase text-[var(--od-brand)]">{group.status}</span></div><p className="mt-1 text-xs text-gray-500">{group.area}</p></Link>) : <p className="rounded-xl border bg-white p-8 text-center text-gray-500">You haven&apos;t joined a group yet. <Link href="/buy-together" className="font-bold text-[var(--od-brand)] underline">Explore groups</Link></p>}</div></div>
}
