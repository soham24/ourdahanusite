'use client'

import { useActionState } from 'react'
import { moderateDealerOffer } from '@/app/actions/buy-together-offers'
import { formatINR } from '@/lib/buy-together-offers'
import type { FormState } from '@/lib/buy-together'
import type { AdminGroupOffer } from '@/lib/data/buy-together-offers'

function DealerModerationActions({ offer }: { offer: AdminGroupOffer }) {
  const [state, action, pending] = useActionState<FormState, FormData>(moderateDealerOffer, { error: '' })
  return <form action={action} className="mt-3 flex flex-wrap items-center gap-2">
    <input type="hidden" name="offerId" value={offer.id} />
    {offer.status === 'pending' && <>
      <button disabled={pending} type="submit" name="decision" value="approved" className="rounded-lg bg-green-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Approve quote</button>
      <button disabled={pending} type="submit" name="decision" value="rejected" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-800 disabled:opacity-50">Reject</button>
    </>}
    {offer.status === 'approved' && <button disabled={pending} name="decision" value="withdrawn" type="submit" className="rounded-lg border border-red-300 px-3 py-2 text-xs font-bold text-red-800 disabled:opacity-50">Withdraw quote</button>}
    {state.error && <span role="alert" className="text-xs text-red-700">{state.error}</span>}
    {state.success && <span role="status" className="text-xs text-green-700">{state.success}</span>}
  </form>
}

export default function DealerOffersPanel({ offers }: { offers: AdminGroupOffer[] }) {
  return <details className="mt-4 rounded-lg border border-stone-200 bg-white p-3">
    <summary className="cursor-pointer text-sm font-bold">Dealer quotations ({offers.length}) · {offers.filter(o=>o.status==='pending').length} awaiting review</summary>
    <div className="mt-4 space-y-4">
      {offers.length === 0 && <p className="text-sm text-gray-500">No quotations submitted yet. Share this group with local sellers.</p>}
      {offers.map(offer => <div key={offer.id} className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><strong className="text-base">{offer.dealer_name}</strong><p className="mt-1 text-xs text-gray-500">{offer.dealer_location} · {offer.variant}</p></div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase">{offer.status}</span>
        </div>
        <p className="mt-2 text-lg font-bold">{formatINR(offer.price_inr)} per item</p>
        {offer.reference_price_inr && <p className="text-xs text-gray-500">Seller-stated reference: {formatINR(offer.reference_price_inr)}</p>}
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{offer.inclusions}</p>
        <p className="mt-2 text-xs text-gray-600">Expires: {new Date(offer.expires_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })} · <strong>{offer.confirmations} buyer confirmations</strong> · {offer.declines} declines</p>
        <details className="mt-3"><summary className="cursor-pointer text-xs font-bold">Private dealer contact (admin only)</summary><p className="mt-2 break-words text-xs">{offer.dealer_email} · {offer.dealer_phone}</p></details>
        <DealerModerationActions offer={offer} />
      </div>)}
    </div>
  </details>
}
