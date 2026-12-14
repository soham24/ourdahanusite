'use client'

import { useActionState } from 'react'
import { siteConfig } from '@/lib/site'
import { createBuyingGroup } from '@/app/actions/buy-together'
import { BUY_CATEGORIES, type FormState } from '@/lib/buy-together'

export default function CreateForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createBuyingGroup, { error: '' })
  return <form action={action} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
    <div><h2 className="text-lg font-bold">What do you want to buy?</h2><p className="text-xs text-gray-500">Every group is reviewed before it appears publicly. The default target is 10 buyers.</p></div>
    <label className="block text-sm font-semibold">Product / group title *<input required minLength={8} maxLength={120} name="title" placeholder="e.g. Honda Activa 125, 2027 model" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-semibold">Category *<select required name="category" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal">{BUY_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></label>
      <label className="block text-sm font-semibold">Town / area *<input required name="area" minLength={2} maxLength={80} defaultValue="Dahanu" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
      <label className="block text-sm font-semibold">Brand (optional)<input name="brand" maxLength={70} placeholder="Honda, Apple, Dell…" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
      <label className="block text-sm font-semibold">Exact model (optional)<input name="model" maxLength={100} placeholder="Model, variant, colour…" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
    </div>
    <label className="block text-sm font-semibold">Specifications / preferred deal details<textarea name="details" maxLength={600} rows={3} placeholder="Variant, storage, quantity, preferred delivery and anything essential" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
    <hr className="border-stone-200" />
    <h2 className="text-lg font-bold">Your contact details (admin only)</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-semibold">Full name *<input required name="name" minLength={2} maxLength={80} autoComplete="name" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
      <label className="block text-sm font-semibold">Mobile number *<input required name="phone" pattern="[6-9][0-9]{9}" inputMode="numeric" maxLength={10} placeholder="10 digits" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
    </div>
    <label className="block text-sm font-semibold">Your locality<input name="locality" maxLength={80} placeholder="e.g. Dahanu West" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
    <p className="text-xs text-gray-500">Signed in as {email}.</p>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="consent" value="yes" required className="mt-1" /><span>I agree that OurDahanu may securely store my details and contact me about this group. Only admins can view buyers’ contact details. Joining is non-binding. See our <a className="font-semibold underline" href={`https://${siteConfig.domain}/privacy`}>Privacy Policy</a> and <a className="font-semibold underline" href={`https://${siteConfig.domain}/terms`}>Terms</a>.</span></label>
    {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    <button disabled={pending} type="submit" className="od-button-primary w-full px-4 py-3 text-sm disabled:opacity-50">{pending ? 'Creating…' : 'Create request & join as buyer #1'}</button>
  </form>
}
