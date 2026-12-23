'use client'

import { useActionState } from 'react'
import { setBuyingGroupMilestoneEmail } from '@/app/actions/buy-together'

export default function MilestoneEmailPreference({ groupId, enabled, alreadySent }: {
  groupId: string
  enabled: boolean
  alreadySent: boolean
}) {
  const [state, submit, pending] = useActionState(setBuyingGroupMilestoneEmail, { error: '' })
  // Keep the persisted value on an error; the server action revalidates the
  // route on success, so remounting cannot invent a saved preference.
  const active = state.success === 'Target email enabled.' ? true : state.success === 'Target email disabled.' ? false : enabled
  if (alreadySent) return <p className="mt-3 text-sm text-green-900">The target email has already been submitted to the email provider; delivery is not guaranteed.</p>
  return <form action={submit} className="mt-4 rounded-xl border border-green-200 bg-white p-4">
    <input type="hidden" name="groupId" value={groupId} />
    <input type="hidden" name="preference" value={active ? 'off' : 'on'} />
    <p className="text-sm font-bold">Target reached email: {active ? 'On' : 'Off'}</p>
    <p className="mt-1 text-sm text-gray-700">Optional: receive one private email when the buyer target is reached and the admin sends an update. You can change this preference anytime before the email is submitted.</p>
    <button type="submit" disabled={pending} aria-pressed={active} className="mt-3 min-h-10 rounded-lg border border-green-700 px-4 py-2 text-sm font-semibold text-green-900 disabled:opacity-50">
      {pending ? 'Saving…' : active ? 'Turn target email off' : 'Email me when target is reached'}
    </button>
    {(state.error || state.success) && <p role={state.error ? 'alert' : 'status'} className="mt-2 text-sm text-gray-800">{state.error || state.success}</p>}
  </form>
}
