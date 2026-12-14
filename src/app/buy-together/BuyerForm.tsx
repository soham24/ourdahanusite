'use client'

import { siteConfig } from '@/lib/site'
import { useActionState } from 'react'
import type { FormState } from '@/lib/buy-together'

export default function BuyerForm({ action, kind, groupId, email }: {
  action: (state: FormState, data: FormData) => Promise<FormState>
  kind: 'create' | 'join'
  groupId?: string
  email: string
}) {
  const [state, formAction, pending] = useActionState(action, { error: '' })
  return <form action={formAction} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
    {groupId && <input type="hidden" name="groupId" value={groupId} />}
    <h2 className="text-lg font-bold">{kind === 'create' ? 'Your private contact details' : 'Join this buying group'}</h2>
    <p className="text-sm text-gray-600">Your details go only to the OurDahanu admin team. Other buyers cannot view them.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-semibold">Your full name <input required name="name" minLength={2} maxLength={80} autoComplete="name" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
      <label className="block text-sm font-semibold">Mobile number <input required name="phone" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
    </div>
    <label className="block text-sm font-semibold">Area (optional) <input name="locality" maxLength={80} placeholder="e.g. Dahanu West" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 font-normal" /></label>
    <p className="text-xs text-gray-500">Your sign-in email: {email}</p>
    <label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" name="consent" value="yes" required className="mt-1.5" /><span>I agree that OurDahanu may store these details and contact me by email or phone about this group. My identity stays hidden from other buyers. Joining does not require me to purchase anything. Read our <a className="font-semibold underline" href={`https://${siteConfig.domain}/privacy`}>Privacy Policy</a> and <a className="font-semibold underline" href={`https://${siteConfig.domain}/terms`}>Terms</a>.</span></label>
    {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    {state.success && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{state.success}</p>}
    <button type="submit" disabled={pending || Boolean(state.success)} className="od-button-primary w-full rounded-xl px-4 py-3 text-sm disabled:opacity-50">
      {pending ? 'Saving…' : kind === 'create' ? 'Submit for admin review' : 'Count me in'}
    </button>
  </form>
}
