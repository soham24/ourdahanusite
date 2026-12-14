import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import Link from 'next/link'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { joinBuyingGroup, leaveBuyingGroup } from '@/app/actions/buy-together'
import { CATEGORY_LABELS, validGroupId } from '@/lib/buy-together'
import { getBuyTogetherGroup, isBuyTogetherMember } from '@/lib/data/buy-together'
import { createClient } from '@/lib/supabase/server'
import { buildStandaloneLoginHref, getStandaloneSubdomain } from '@/lib/standalone-hosts'
import BuyerForm from '../../BuyerForm'
import { getUserRole } from '@/app/actions/admin'

export default async function BuyingGroupDetail({ params }: { params: Promise<{ id: string }> }) {
  if (!BUY_TOGETHER_ENABLED) notFound()
  const { id } = await params
  if (!validGroupId(id)) notFound()
  const group = await getBuyTogetherGroup(id)
  if (!group) notFound()
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  const joined = user ? await isBuyTogetherMember(id, user.id) : false
  if (group.status === 'pending' && user?.id !== group.created_by) {
    const { role } = await getUserRole(db)
    if (role !== 'admin') notFound()
  }
  const canJoin = group.status === 'open'
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'buytogether.ourdahanu.in'
  const path = getStandaloneSubdomain(host) === 'buytogether' ? '/g/' + id : '/buy-together/g/' + id
  return <div className="mx-auto max-w-3xl space-y-6">
    <Link href="/buy-together" className="text-sm font-semibold text-[var(--od-brand)]">← All buying groups</Link>
    <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
      <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold uppercase text-orange-800">{CATEGORY_LABELS[group.category]}</span>
      <h1 className="mt-4 font-display text-3xl sm:text-5xl">{group.title}</h1>
      <p className="mt-3 text-sm text-gray-600">{group.brand && `${group.brand} · `}{group.model && `${group.model} · `}{group.area}</p>
      {group.details && <p className="mt-6 whitespace-pre-wrap border-t pt-5 text-sm leading-7 text-gray-700">{group.details}</p>}
      <div className="mt-7 rounded-xl bg-stone-50 p-5">
        <div className="flex items-baseline justify-between gap-2"><strong className="text-2xl">{group.memberCount} <span className="text-sm font-normal">interested buyers</span></strong><span className="text-sm text-gray-600">Target: {group.target_count}</span></div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-stone-200"><div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.min(100, group.memberCount / group.target_count * 100)}%` }} /></div>
        <p className="mt-2 text-xs text-gray-500">{group.status === 'pending' ? 'Awaiting admin review. Only the creator can see this group.' : group.status === 'negotiating' ? 'The admin is coordinating offers.' : group.status === 'closed' ? 'This group is closed.' : 'More interested buyers help us approach sellers. Price and availability are not guaranteed.'}</p>
      </div>
    </section>
    {joined ? <div className="rounded-2xl border border-green-200 bg-green-50 p-6"><strong className="text-green-800">You&apos;re counted in this group ✓</strong><p className="mt-2 text-sm text-green-800">Your details are private. Watch your email for an update from OurDahanu.</p><form action={leaveBuyingGroup} className="mt-4"><input name="groupId" type="hidden" value={id}/><button className="text-xs font-bold text-red-700 underline">Leave group and remove my contact details</button></form></div> :
      canJoin ? user?.email ? <BuyerForm kind="join" action={joinBuyingGroup} groupId={id} email={user.email} /> : <div className="rounded-2xl border bg-white p-6 text-center"><h2 className="text-xl font-bold">Want to join?</h2><p className="my-3 text-sm text-gray-600">Sign in to count your interest. Other buyers will not see your identity.</p><a href={buildStandaloneLoginHref(host, path)} className="od-button-primary inline-block px-5 py-3 text-sm">Sign in to join</a></div>
      : <p className="rounded-xl border bg-white p-5 text-sm text-gray-600">This group is not accepting new buyers.</p>}
  </div>
}
