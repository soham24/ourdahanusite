'use client'

import { useActionState } from 'react'
import { respondToDealerOffer } from '@/app/actions/buy-together-offers'
import type { FormState } from '@/lib/buy-together'

export default function BuyerOfferDecision({ groupId, offerId, selected }: {
  groupId: string
  offerId: string
  selected: 'confirmed' | 'declined' | null
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(respondToDealerOffer, { error: '' })
  return <form action={action} className="mt-4 space-y-2">
    <input type="hidden" name="groupId" value={groupId} />
    <input type="hidden" name="offerId" value={offerId} />
    <div className="flex flex-wrap gap-2">
      <button type="submit" name="decision" value="confirmed" disabled={pending} className="rounded-lg bg-green-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{selected === 'confirmed' ? '✓ I would buy at this price' : 'I’d buy at this price'}</button>
      <button type="submit" name="decision" value="declined" disabled={pending} className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold disabled:opacity-50">{selected === 'declined' ? '✓ Not for me' : 'Not for me'}</button>
    </div>
    {state.error && <p role="alert" className="text-xs text-red-700">{state.error}</p>}
    <p className="text-xs text-gray-500">This is non-binding purchase interest, not a reservation or payment. You can change your mind.</p>
  </form>
}
