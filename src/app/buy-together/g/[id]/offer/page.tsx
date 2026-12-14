import { connection } from 'next/server'
import Link from 'next/link'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { validGroupId } from '@/lib/buy-together'
import { getBuyTogetherGroup } from '@/lib/data/buy-together'
import { getMyOfferForGroup } from '@/lib/data/buy-together-offers'
import { createClient } from '@/lib/supabase/server'
import { buildStandaloneLoginHref, getStandaloneSubdomain } from '@/lib/standalone-hosts'
import DealerOfferForm from './DealerOfferForm'

export default async function OfferQuotePage({ params }: { params: Promise<{ id: string }> }) {
  if (!BUY_TOGETHER_ENABLED) notFound()
  await connection()
  const { id } = await params
  if (!validGroupId(id)) notFound()
  const group = await getBuyTogetherGroup(id)
  if (!group || !['open', 'negotiating'].includes(group.status)) notFound()
  const auth = await createClient()
  const { data: { user } } = await auth.auth.getUser()
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'buytogether.ourdahanu.in'
  const path = getStandaloneSubdomain(host) === 'buytogether' ? `/g/${id}/offer` : `/buy-together/g/${id}/offer`
  return <div className="mx-auto max-w-2xl">
    <Link href={`/buy-together/g/${id}`} className="text-sm font-semibold text-[var(--od-brand)]">← Back to group</Link>
    <h1 className="mt-4 font-display text-3xl sm:text-4xl">Bid for this group</h1>
    <p className="mt-2 text-sm text-gray-600">Submit a competitive offer for <strong>{group.title}</strong> in {group.area}. {group.memberCount} people have shown interest.</p>
    {!user?.email ? <div className="mt-6 rounded-xl border bg-white p-7 text-center"><h2 className="text-lg font-bold">Sign in as a seller</h2><p className="mt-2 text-sm text-gray-600">Your quote will be tied to your OurDahanu account and checked by an admin.</p><a href={buildStandaloneLoginHref(host, path)} className="od-button-primary mt-4 inline-block px-5 py-3 text-sm">Sign in to quote</a></div>
      : await getMyOfferForGroup(id, user.id) ? <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-6 text-sm"><strong>You&apos;ve already submitted a quote.</strong><p className="mt-2">Only one quotation per seller account is accepted for each group. Ask the OurDahanu admin if you need to revise it.</p></div>
      : <DealerOfferForm groupId={id} email={user.email} />}
  </div>
}
