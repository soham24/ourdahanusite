'use client'

import { useActionState } from 'react'
import { submitDealerOffer } from '@/app/actions/buy-together-offers'
import type { FormState } from '@/lib/buy-together'

export default function DealerOfferForm({ groupId, email }: { groupId: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitDealerOffer, { error: '' })
  const today = new Date()
  const min = new Date(today.getTime() + 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const max = new Date(today.getTime() + 30 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  return <form action={action} className="mt-6 space-y-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
    <input type="hidden" name="groupId" value={groupId} />
    <h2 className="text-xl font-bold">Your dealership & quotation</h2>
    <p className="text-sm text-gray-600">Only the business name, location, product, price and offer terms appear publicly after OurDahanu reviews your submission. Contact details stay admin-only.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Dealership name *<input required name="dealer_name" minLength={3} maxLength={120} placeholder="ABC Motors" className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
      <label className="text-sm font-semibold">Dealership location *<input required name="dealer_location" minLength={2} maxLength={100} placeholder="Dahanu / Boisar" className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
      <label className="text-sm font-semibold">Dealer contact number *<input required name="dealer_phone" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit Indian number" className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
      <label className="text-sm font-semibold">Exact product and variant *<input required name="variant" minLength={2} maxLength={160} placeholder="Honda Activa 125 Disc" className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
      <label className="text-sm font-semibold">Final price per unit (₹) *<input required name="price_inr" type="number" min={100} max={999999999} step=".01" placeholder="98500" className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
      <label className="text-sm font-semibold">Reference / regular price (₹), optional<input name="reference_price_inr" type="number" min={100} max={999999999} step=".01" placeholder="105000" className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
      <label className="text-sm font-semibold">Offer expires on *<input name="expires_at" required type="date" min={min} max={max} defaultValue={max} className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
    </div>
    <label className="block text-sm font-semibold">Precisely what is included? *<textarea required name="inclusions" minLength={10} maxLength={1200} rows={5} placeholder="Specify variant, all taxes, delivery, warranty, accessories, RTO/insurance for vehicles, exclusions and any minimum purchase conditions. Buyers need comparable final prices." className="mt-1 w-full rounded-lg border border-stone-300 p-3 font-normal" /></label>
    <p className="text-xs text-gray-500">Signed in as {email}. One quotation per dealer account per group. Quotes are reviewed before publication. No buyer contact information will be shared with you.</p>
    <label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" name="consent" value="yes" required className="mt-1.5" /><span>I am authorised to quote for this business. My pricing and inclusions are accurate, and I consent to OurDahanu contacting me about this enquiry. This is not a confirmed order or payment request.</span></label>
    {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    <button type="submit" disabled={pending} className="od-button-primary w-full rounded-xl px-5 py-3 text-sm disabled:opacity-50">{pending ? 'Submitting…' : 'Submit quotation for admin review'}</button>
  </form>
}
