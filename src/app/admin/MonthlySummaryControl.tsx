'use client'

import { useState, useTransition } from 'react'
import { Mail } from 'lucide-react'

import { setMonthlySummaryEnabled } from '@/app/actions/settings'
import type { MonthlySummarySetting } from '@/lib/monthly-summary-settings'

export default function MonthlySummaryControl({ setting }: { setting: MonthlySummarySetting }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const enabled = setting === 'enabled'
  const unavailable = setting === 'unavailable'

  function toggle() {
    setError(null)
    startTransition(async () => {
      try {
        const result = await setMonthlySummaryEnabled(!enabled)
        if (result.error) setError(result.error)
      } catch {
        setError('Could not confirm the change. Reload the page and try again.')
      }
    })
  }

  return (
    <section aria-labelledby="monthly-summary-heading" className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-blue-100 bg-blue-50 text-blue-700">
            <Mail size={18} />
          </span>
          <div>
            <h2 id="monthly-summary-heading" className="text-sm font-bold text-gray-950">Monthly business summaries</h2>
            <p id="monthly-summary-description" className="mt-1 text-xs leading-5 text-gray-600">
              Send business owners their previous month&apos;s views, contact activity and reviews on the 1st at 9:00 AM IST.
              Turning this off stops future monthly summaries without affecting other notifications. An in-flight delivery may finish.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="monthly-summary-heading"
          aria-describedby="monthly-summary-description"
          onClick={toggle}
          disabled={pending || unavailable}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span aria-hidden="true" className={`relative h-6 w-11 rounded-full transition-colors ${enabled ? 'bg-green-600' : 'bg-gray-400'}`}>
            <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-6 left-0' : 'translate-x-1 left-0'}`} />
          </span>
          {pending ? 'Saving…' : unavailable ? 'Unavailable' : enabled ? 'On' : 'Off'}
        </button>
      </div>
      {unavailable && <p role="alert" className="mt-3 text-xs text-red-700">Unable to read the setting. Reload to try again.</p>}
      {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
    </section>
  )
}
