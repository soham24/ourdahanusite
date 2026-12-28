'use client'

import Link from 'next/link'
import { useDeferredValue, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Clock, Plus, Search } from 'lucide-react'

import CategoryFilter from './CategoryFilter'
import ListingCard from './ListingCard'
import type { DirectoryListing } from './directory-data'
import { findCategoryBySlug } from '@/lib/listing-category'
import { useCurrentMinute } from '@/components/OpenNowBadge'
import { indiaMoment, normalizeOpeningHours, openStatus } from '@/lib/opening-hours'
import Input from '@/components/ui/Input'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'

type SortKey = 'recommended' | 'top-rated' | 'most-reviewed' | 'newest' | 'a-z'

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'top-rated', label: 'Top rated' },
  { value: 'most-reviewed', label: 'Most reviewed' },
  { value: 'newest', label: 'Newest' },
  { value: 'a-z', label: 'A to Z' },
]

interface Props {
  activeCategory: string | null
  activeGroup?: string | null
  listings: DirectoryListing[]
  sortedCategories: string[]
  categoryCounts: Record<string, number>
}

function sortListings(listings: DirectoryListing[], sortKey: SortKey): DirectoryListing[] {
  const copy = [...listings]

  switch (sortKey) {
    case 'top-rated':
      return copy.sort((a, b) => {
        const scoreA = (a.rating || 0) * 100 + (a.review_count || 0)
        const scoreB = (b.rating || 0) * 100 + (b.review_count || 0)
        return scoreB - scoreA
      })
    case 'most-reviewed':
      return copy.sort((a, b) => (b.review_count || 0) - (a.review_count || 0))
    case 'newest':
      return copy.sort((a, b) => {
        const aTime = a.created_at ? Date.parse(a.created_at) : a.updated_at ? Date.parse(a.updated_at) : 0
        const bTime = b.created_at ? Date.parse(b.created_at) : b.updated_at ? Date.parse(b.updated_at) : 0
        return bTime - aTime
      })
    case 'a-z':
      return copy.sort((a, b) => a.name.localeCompare(b.name))
    default:
      return copy
  }
}

export default function ListingsDirectoryResults({
  activeCategory,
  activeGroup = null,
  listings,
  sortedCategories,
  categoryCounts,
}: Props) {
  const searchParams = useSearchParams()
  const searchQuery = searchParams.get('q') || ''
  // A subgroup filter stays within the group route, so 'All Food & Dining'
  // remains available and queries, sorting and category membership are kept.
  const groupMember = activeGroup ? findCategoryBySlug(sortedCategories, searchParams.get('member') || '') : null

  const sortKey = SORT_OPTIONS.find((option) => option.value === searchParams.get('sort'))?.value || 'recommended'
  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(window.location.search)
    if (value) params.set(key, value)
    else params.delete(key)
    const query = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
  }
  const setSearchQuery = (value: string) => updateParam('q', value)
  const setSortKey = (value: SortKey) => updateParam('sort', value === 'recommended' ? '' : value)
  const deferredQuery = useDeferredValue(searchQuery.trim().toLowerCase())
  const openOnly = searchParams.get('open') === '1'
  const minute = useCurrentMinute()

  // Only businesses that have set their hours can be shown as open; the
  // filter is offered once any of them have.
  const hoursById = useMemo(
    () => new Map(listings.map((listing) => [listing.id, normalizeOpeningHours(listing.opening_hours)])),
    [listings],
  )
  const withHours = [...hoursById.values()].filter(Boolean).length
  const isOpen = (id: string) => {
    const hours = hoursById.get(id)
    return minute !== null && !!hours && openStatus(hours, indiaMoment(new Date(minute * 60_000))).open
  }

  const matchingListings = listings.filter((listing) => {
    if (groupMember && listing.category !== groupMember) return false
    if (openOnly && !isOpen(listing.id)) return false
    if (!deferredQuery) return true

    const haystack = [
      listing.name,
      listing.category,
      listing.tagline,
      listing.description,
      listing.address,
      listing.phone,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return deferredQuery.split(/\s+/).every((term) => haystack.includes(term))
  })

  const sortedListings = sortListings(matchingListings, sortKey)
  const activeLabel = groupMember || activeCategory || activeGroup
  const countLabel = activeLabel
    ? `${sortedListings.length} ${activeLabel.toLowerCase()} result${sortedListings.length === 1 ? '' : 's'}`
    : `${sortedListings.length} business result${sortedListings.length === 1 ? '' : 's'}`

  return (
    <>
      <Card padding="sm" className="mb-4 grid grid-cols-[1fr_auto] items-center gap-2 sm:flex">
        <div className="col-span-2 min-w-0 sm:flex-1">
          <Input
            type="text"
            aria-label="Search businesses, services or areas"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by business, category, service, or area..."
            icon={<Search size={18} />}
            className="w-full h-11"
          />
        </div>

        <select
          aria-label="Sort businesses"
          value={sortKey}
          onChange={(event) => setSortKey(event.target.value as SortKey)}
          className="h-11 flex-shrink-0 rounded-xl border border-[var(--od-border)] bg-white px-2 sm:px-3 py-2 text-sm text-[var(--od-ink)] outline-none transition-all focus:border-[var(--od-brand)] focus:ring-4 focus:ring-[rgba(192,88,46,0.11)]"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <Link
          href="/listings/submit"
          className="sm:hidden flex-shrink-0 inline-flex items-center justify-center h-11 w-11 bg-brand rounded-xl text-bg"
          aria-label="Add Business"
        >
          <Plus size={16} />
        </Link>
        {/* Wrapper controls responsive visibility — `hidden` on <Button> itself
            is overridden by the component's base `inline-flex` in the cascade. */}
        <div className="hidden sm:block flex-shrink-0">
          <Button
            href="/listings/submit"
            variant="primary"
            size="md"
            icon={<Plus size={16} />}
          >
            Add Business
          </Button>
        </div>
      </Card>

      <CategoryFilter
        sortedCategories={sortedCategories}
        activeCategory={groupMember || activeCategory || 'All'}
        activeGroup={activeGroup}
        categoryCounts={categoryCounts}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-[var(--od-muted)]">
          <span className="font-bold text-[var(--od-ink)]">{countLabel}</span>
          {deferredQuery ? <> for &quot;{searchQuery.trim()}&quot;</> : null}
          {openOnly ? <> open now</> : null}
        </p>
        {withHours > 0 && (
          <button
            type="button"
            aria-pressed={openOnly}
            onClick={() => updateParam('open', openOnly ? '' : '1')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
              openOnly
                ? 'border-green-700 bg-green-700 text-white'
                : 'border-[var(--od-border)] bg-white text-[var(--od-ink-2)] hover:border-green-700'
            }`}
          >
            <Clock size={14} aria-hidden /> Open now
          </button>
        )}
        {deferredQuery ? (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-sm font-semibold text-[var(--od-brand)] transition-colors hover:text-[var(--od-brand-strong)]"
          >
            Clear search
          </button>
        ) : null}
      </div>

      {sortedListings.length > 0 ? (
        <div className="mb-16 grid grid-cols-1 gap-5 md:grid-cols-2">
          {sortedListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <Card padding="lg" className="mb-16 text-center">
          <div className="text-5xl mb-4">🏪</div>
          <h2 className="text-xl font-bold text-[var(--od-ink)] mb-2">
            No matching listings found
          </h2>
          <p className="text-sm text-[var(--od-muted)] max-w-md mx-auto">
            Try a different business name, category, or area. You can also add the first listing for this search.
          </p>
          <Button
            href="/listings/submit"
            variant="primary"
            size="md"
            icon={<Plus size={15} />}
            className="mt-6"
          >
            Add Your Business
          </Button>
        </Card>
      )}
    </>
  )
}
