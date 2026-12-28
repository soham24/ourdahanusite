'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { CalendarClock } from 'lucide-react'

import type { AppointmentDirectoryEntry } from '@/lib/data/appointment-directory'
import {
  groupAppointmentDirectoryEntries,
  type AppointmentDirectoryState,
} from '@/lib/appointment-directory-sections'
import { getListingHref } from '@/lib/listing-url'
import { buildAbsoluteUrl } from '@/lib/site'

function formatSlotDate(value: string): string {
  return new Date(`${value}T12:00:00+05:30`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  })
}

function formatTime(value: string): string {
  const hour = Number.parseInt(value.slice(0, 2), 10)
  const minute = value.slice(3, 5)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  return `${hour % 12 === 0 ? 12 : hour % 12}:${minute} ${suffix}`
}

function DirectoryCard({
  entry,
  state,
}: {
  entry: AppointmentDirectoryEntry
  state: AppointmentDirectoryState
}) {
  const contactOnly = state === 'contact'

  return (
    <li className="od-card p-5">
      <div className="flex items-start gap-3">
        {entry.imageUrl ? (
          <Image
            src={entry.imageUrl}
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-[14px] object-cover"
          />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--color-gray-100)]">
            <CalendarClock size={18} className="text-[var(--od-muted)]" aria-hidden />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-[15px] font-bold">{entry.name}</h3>
          <p className="mt-0.5 text-xs text-[var(--od-muted)]">
            {entry.category ?? 'Appointments'}
            {!contactOnly && (entry.bookingFee > 0 ? ` · ₹${entry.bookingFee} to book` : ' · Free to book')}
          </p>
        </div>
      </div>

      <div className="mt-4">
        {state === 'available' ? (
          <div className="flex flex-wrap gap-1.5">
            {entry.nextSlots.map((slot) => (
              <span
                key={`${slot.date}-${slot.start}`}
                className="rounded-lg border border-[var(--od-border)] bg-white px-2.5 py-1 text-[11px] font-semibold"
              >
                {formatSlotDate(slot.date)} · {formatTime(slot.start)}
              </span>
            ))}
          </div>
        ) : state === 'schedule' ? (
          <p className="text-xs text-[var(--od-muted)]">
            No open slots shown in the next two weeks.
          </p>
        ) : (
          <p className="text-xs text-[var(--od-muted)]">
            Online booking isn&apos;t ready yet. Contact the business for availability and fees.
          </p>
        )}
      </div>

      {contactOnly ? (
        <Link
          href={entry.subdomain
            ? getListingHref(entry.listingId, entry.subdomain)
            : buildAbsoluteUrl(`/listings/${entry.listingId}`)}
          className="od-button-secondary mt-4 flex w-full items-center justify-center py-2.5 text-sm"
        >
          Contact the business
        </Link>
      ) : (
        <Link
          href={`/appointments/${entry.subdomain}`}
          className={`${state === 'available' ? 'od-button-primary' : 'od-button-secondary'} mt-4 flex w-full items-center justify-center py-2.5 text-sm`}
        >
          {state === 'available' ? 'Book a slot' : 'See schedule'}
        </Link>
      )}
    </li>
  )
}

const sections = [
  {
    state: 'available',
    heading: 'Available to book online',
    description: 'These businesses have open slots in the next two weeks. Times are shown in IST; availability may change.',
  },
  {
    state: 'schedule',
    heading: 'Online schedules without open slots',
    description: 'These businesses take online bookings, but no open slots are currently shown. Check their schedule for later dates.',
  },
  {
    state: 'contact',
    heading: 'Contact directly to book',
    description: 'Online booking is not ready for these businesses. Their business pages have contact information.',
  },
] as const

export default function DirectoryList({ entries }: { entries: AppointmentDirectoryEntry[] }) {
  const [category, setCategory] = useState<string | null>(null)

  const categories = useMemo(() => {
    const seen = new Map<string, number>()
    for (const entry of entries) {
      if (!entry.category) continue
      seen.set(entry.category, (seen.get(entry.category) ?? 0) + 1)
    }
    return [...seen.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [entries])

  const visible = category ? entries.filter((entry) => entry.category === category) : entries
  const groups = groupAppointmentDirectoryEntries(visible)

  return (
    <>
      {categories.length > 1 && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-semibold text-[var(--od-muted)]" id="appointments-category-label">Filter all businesses by category</p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="appointments-category-label">
            {([[null, entries.length] as const, ...categories]).map(([label, count]) => (
              <button
                key={label ?? 'all'}
                type="button"
                aria-pressed={category === label}
                onClick={() => setCategory(label)}
                className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  category === label
                    ? 'border-[var(--od-brand)] bg-[var(--od-brand)] text-white'
                    : 'border-[var(--od-border)] bg-white text-[var(--od-ink-2)]'
                }`}
              >
                {label ?? 'All businesses'} ({count})
              </button>
            ))}
          </div>
        </div>
      )}

      <p role="status" className="mt-6 rounded-2xl border border-[var(--od-border)] bg-[var(--color-surface-2)] px-4 py-3 text-sm text-[var(--od-ink-2)]">
        <strong>{groups.available.length}</strong> available to book online ·{' '}
        <strong>{groups.schedule.length}</strong> without open slots ·{' '}
        <strong>{groups.contact.length}</strong> contact to book
      </p>

      {groups.available.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed border-[var(--od-border)] px-4 py-5 text-sm text-[var(--od-muted)]">
          No online slots currently shown{category ? ' for this category' : ''}. Check other schedules or contact a business directly below.
        </p>
      )}

      {sections.map(({ state, heading, description }) => (
        groups[state].length > 0 && (
          <section key={state} className="mt-8" aria-labelledby={`appointment-section-${state}`}>
            <h2 id={`appointment-section-${state}`} className="font-display text-2xl leading-tight">
              {heading} <span className="font-sans text-sm font-semibold text-[var(--od-muted)]">({groups[state].length})</span>
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--od-muted)]">{description}</p>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {groups[state].map((entry) => (
                <DirectoryCard key={entry.listingId} entry={entry} state={state} />
              ))}
            </ul>
          </section>
        )
      ))}
    </>
  )
}
