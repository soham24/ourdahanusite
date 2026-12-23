'use client'

import { useActionState } from 'react'
import { changeBuyingGroupStatus, notifyBuyingGroup } from '@/app/actions/admin-buy-together'
import type { FormState } from '@/lib/buy-together'

function StatusControl({ groupId, status }: { groupId: string; status: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeBuyingGroupStatus, { error: '' })
  return <form action={action} className="flex flex-wrap items-center gap-2">
    <input type="hidden" name="groupId" value={groupId} />
    <select name="status" defaultValue={status} className="rounded-lg border px-2 py-2 text-sm">
      {status === 'pending' && <option value="pending" disabled>Pending review</option>}
      <option value="open">Open (approved)</option><option value="negotiating">Negotiating</option><option value="closed">Closed / rejected</option>
    </select>
    <button disabled={pending} className="rounded-lg bg-gray-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Save</button>
    {(state.error || state.success) && <span role="status" className="text-xs">{state.error || state.success}</span>}
  </form>
}

function NotifyControl({ groupId, count, target, unnotified }: { groupId: string; count: number; target: number; unnotified: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(notifyBuyingGroup, { error: '' })
  return <form action={action} className="flex flex-wrap items-center gap-2">
    <input type="hidden" name="groupId" value={groupId} />
    <button disabled={pending || count < target || unnotified === 0} className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
      {pending ? 'Sending…' : `Notify opted-in buyers (${unnotified} pending)`}
    </button>
    {(state.error || state.success) && <span role="status" className="text-xs">{state.error || state.success}</span>}
  </form>
}

export default function AdminGroupControls(props: { groupId: string; status: string; count: number; target: number; unnotified: number; preferencesAvailable: boolean }) {
  return <div className="mt-4 flex flex-wrap gap-3"><StatusControl groupId={props.groupId} status={props.status} />
    {['open', 'negotiating'].includes(props.status) && (props.preferencesAvailable ? <NotifyControl {...props} /> : <p className="text-xs text-gray-600">Target emails unavailable until preference setup is complete. No emails can be sent.</p>)}</div>
}
