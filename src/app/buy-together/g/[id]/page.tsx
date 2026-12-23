import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import Link from 'next/link'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { joinBuyingGroup, leaveBuyingGroup } from '@/app/actions/buy-together'
import { CATEGORY_LABELS, validGroupId } from '@/lib/buy-together'
import { getBuyTogetherGroup, getBuyTogetherMilestonePreference, isBuyTogetherMember } from '@/lib/data/buy-together'
import { createClient } from '@/lib/supabase/server'
import { buildStandaloneLoginHref, getStandaloneSubdomain } from '@/lib/standalone-hosts'
import BuyerForm from '../../BuyerForm'
import BuyerOfferDecision from './BuyerOfferDecision'
import ShareGroup from './ShareGroup'
import MilestoneEmailPreference from './MilestoneEmailPreference'
import { getShareableGroup, groupPhase, groupProgress, groupShareDescription, groupShareUrls } from '@/lib/buy-together-sharing'
import { getPublicOffersForGroup, getMyBuyerDecision, getMyOfferForGroup } from '@/lib/data/buy-together-offers'
import { formatINR } from '@/lib/buy-together-offers'
import { getUserRole } from '@/app/actions/admin'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  // The route is intentionally dynamic. Never expose pending or rejected
  // requests even when a logged-in creator can view its private detail page.
  const { id } = await params
  const group = BUY_TOGETHER_ENABLED && validGroupId(id)
    ? getShareableGroup(await getBuyTogetherGroup(id))
    : null
  if (!group) return { robots: { index: false, follow: false } }
  const title = `${group.title} — Buy Together`
  const description = groupShareDescription(group)
  const { url, image } = groupShareUrls(group.id)
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Buy Together', type: 'website', locale: 'en_IN',
      images: [{ url: image, width: 1200, height: 630, type: 'image/png', alt: `${group.title} — buyer progress snapshot` }] },
    twitter: { title, description, card: 'summary_large_image', images: [image] },
  }
}

export default async function BuyingGroupDetail({ params }: { params: Promise<{ id: string }> }) {
  if (!BUY_TOGETHER_ENABLED) notFound()
  // This route reads session and live data: do not prerender the Supabase
  // fetches under cacheComponents (which causes hanging-promise errors).
  await connection()
  const { id } = await params
  if (!validGroupId(id)) notFound()
  // Start the group and session lookups together instead of waiting for each.
  const [group, db] = await Promise.all([getBuyTogetherGroup(id), createClient()])
  if (!group) notFound()
  const [{ data: { user } }, offers] = await Promise.all([
    db.auth.getUser(),
    group.status === 'pending' ? Promise.resolve([]) : getPublicOffersForGroup(id),
  ])
  if (group.status === 'pending' && user?.id !== group.created_by) {
    const { role } = await getUserRole(db)
    if (role !== 'admin') notFound()
  }
  const [joined, myDealerOffer] = user ? await Promise.all([
    isBuyTogetherMember(id, user.id),
    getMyOfferForGroup(id, user.id),
  ]) : [false, null]
  // Closed is also the admin's rejection status, not proof that this group
  // was ever public. Restrict it to its existing members, creator and admins.
  if (group.status === 'closed' && !joined && user?.id !== group.created_by) {
    const { role } = await getUserRole(db)
    if (role !== 'admin') notFound()
  }
  const [myDecision, milestonePreference] = user && joined ? await Promise.all([
    getMyBuyerDecision(id, user.id),
    group.status !== 'closed' ? getBuyTogetherMilestonePreference(id, user.id) : Promise.resolve(null),
  ]) : [null, null]
  const progress = groupProgress(group.memberCount, group.target_count)
  const phase = groupPhase(group.status, group.memberCount, group.target_count)
  const shareable = getShareableGroup(group)
  const canJoin = group.status === 'open'
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'buytogether.ourdahanu.in'
  const path = getStandaloneSubdomain(host) === 'buytogether' ? '/g/' + id : '/buy-together/g/' + id
  return <div className="mx-auto max-w-3xl space-y-6">
    <Link href="/buy-together" className="text-sm font-semibold text-[var(--od-brand)]">← All buying groups</Link>
    <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap gap-2"><span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold uppercase text-orange-800">{CATEGORY_LABELS[group.category]}</span><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-800">{phase.label}</span></div>
      <h1 className="mt-4 font-display text-3xl sm:text-5xl">{group.title}</h1>
      <p className="mt-3 text-sm text-gray-600">{group.brand && `${group.brand} · `}{group.model && `${group.model} · `}{group.area}</p>
      {group.details && <p className="mt-6 whitespace-pre-wrap border-t pt-5 text-sm leading-7 text-gray-700">{group.details}</p>}
      <div className="mt-7 rounded-xl bg-stone-50 p-5">
        <div className="flex items-baseline justify-between gap-2"><strong className="text-2xl">{group.memberCount} <span className="text-sm font-normal">interested buyers</span></strong><span className="text-sm text-gray-600">Target: {group.target_count}</span></div>
        <div role="progressbar" aria-label="Buyer target progress" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${group.memberCount} interested buyers of ${group.target_count} target`} className="mt-3 h-3 overflow-hidden rounded-full bg-stone-200"><div className="h-full rounded-full bg-orange-500" style={{ width: `${progress.percent}%` }} /></div>
        <p className="mt-2 text-sm font-semibold text-gray-700">{progress.label}</p><p className="mt-1 text-xs text-gray-600">{phase.description}</p>
      </div>
      {shareable && <ShareGroup group={shareable} />}
    </section>
    {group.status !== 'pending' && <section className="space-y-4" aria-label="Dealer quotations">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl">Dealer offers</h2>
          <p className="mt-1 text-sm text-gray-600">Compare admin-reviewed quotations. Always check the exact variant, taxes, delivery and warranty.</p>
        </div>
        {['open', 'negotiating'].includes(group.status) && <Link href={`/buy-together/g/${id}/offer`} className="rounded-xl bg-[#301b12] px-4 py-3 text-sm font-bold text-white">Are you a dealer? Submit a quote →</Link>}
      </div>
      {myDealerOffer && <p className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm">Your dealer submission: <strong className="capitalize">{myDealerOffer.status}</strong>. Only approved, unexpired offers appear below.</p>}
      {offers.length === 0 ? <p className="rounded-xl border border-dashed border-stone-300 bg-white p-7 text-center text-sm text-gray-600">No active approved quotations yet. {shareable ? <>Sell this item? <Link href={`/buy-together/g/${id}/offer`} className="font-semibold text-[var(--od-brand)] underline">Submit a quote for admin review.</Link></> : 'This group is no longer accepting dealer submissions.'}</p> :
        <div className="grid gap-4 md:grid-cols-2">{offers.map((offer, index) => <article key={offer.id} className="rounded-2xl border border-stone-200 bg-white p-5">
          {index === 0 && offers.length > 1 && <span className="mb-2 inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-800">Lowest listed price — compare inclusions</span>}
          <h3 className="text-lg font-bold">{offer.dealer_name}</h3>
          <p className="text-xs text-gray-500">{offer.dealer_location} · {offer.variant}</p>
          <p className="mt-4 font-display text-3xl font-bold text-[var(--od-brand)]">{formatINR(offer.price_inr)} <span className="font-sans text-xs font-normal text-gray-500">per unit</span></p>
          {offer.reference_price_inr !== null && offer.reference_price_inr > offer.price_inr && <p className="mt-1 text-xs text-gray-600">Dealer-stated regular price: {formatINR(offer.reference_price_inr)} · Claimed difference: {formatINR(offer.reference_price_inr - offer.price_inr)} (not independently verified)</p>}
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">{offer.inclusions}</p>
          <p className="mt-3 text-xs text-gray-500">Offer valid until {new Date(offer.expires_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })}. Admin review does not guarantee price, stock or fulfilment.</p>
          {joined && ['open', 'negotiating'].includes(group.status) && <BuyerOfferDecision groupId={id} offerId={offer.id} selected={myDecision?.offer_id === offer.id ? myDecision.response : null} />}
          {!joined && <p className="mt-4 text-xs text-orange-800">Join this buying group to privately express interest in an offer.</p>}
        </article>)}</div>}
      {joined && myDecision && !offers.some(offer => offer.id === myDecision.offer_id) && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Your earlier quote selection is no longer available. Choose another active offer if you wish.</p>}
    </section>}
    {joined ? <div className="rounded-2xl border border-green-200 bg-green-50 p-6"><strong className="text-green-800">You&apos;re counted in this group ✓</strong><p className="mt-2 text-sm text-green-800">Your details are private. Joining does not commit you to buy.</p>{milestonePreference && <MilestoneEmailPreference groupId={id} {...milestonePreference} />}<form action={leaveBuyingGroup} className="mt-4"><input name="groupId" type="hidden" value={id}/><button className="text-xs font-bold text-red-700 underline">Leave group and remove my contact details</button></form></div> :
      canJoin ? user?.email ? <BuyerForm kind="join" action={joinBuyingGroup} groupId={id} email={user.email} /> : <div className="rounded-2xl border bg-white p-6 text-center"><h2 className="text-xl font-bold">Want to join?</h2><p className="my-3 text-sm text-gray-600">Sign in to count your interest. Other buyers will not see your identity.</p><a href={buildStandaloneLoginHref(host, path)} className="od-button-primary inline-block px-5 py-3 text-sm">Sign in to join</a></div>
      : <p className="rounded-xl border bg-white p-5 text-sm text-gray-600">This group is not accepting new buyers.</p>}
  </div>
}
