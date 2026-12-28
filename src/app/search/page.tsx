import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { BookOpen, MapPin, Package, ShoppingBasket, UserRound } from 'lucide-react'
import { formatPaise } from '@/lib/catalog/catalog'
import { getListingHref } from '@/lib/listing-url'
import { createPublicClient } from '@/lib/supabase/public'
import { siteConfig } from '@/lib/site'
import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { getBuyTogetherGroups } from '@/lib/data/buy-together'
import { getPublishedGuides } from '@/lib/guides'
import { buildStandaloneUrl } from '@/lib/standalone-hosts'
import { buildSearchHref, findMatchingBuyingGroups, matchesSearchArea, matchesSearchTerms, parseSearchArea, parseSearchKind, parseSearchQuery, POPULAR_SEARCHES, SEARCH_AREAS, SEARCH_KINDS } from '@/lib/discovery-search'
import SearchBox from './SearchBox'

export const metadata: Metadata = {
  title: 'Search',
  description: `Search local businesses, products, services, professionals and guides in ${siteConfig.town}.`,
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
}

export const unstable_instant = false

interface SearchPageProps {
  searchParams: Promise<{ q?: string | string[]; kind?: string | string[]; area?: string | string[] }>
}

type Hit = {
  kind: string
  listing_id: string
  listing_name: string
  category: string | null
  address: string | null
  rating: number | null
  subdomain: string | null
  item_id: string | null
  item_name: string | null
  price_paise: number | null
}

/** Bounded by the existing search_directory RPC. */
const SEARCH_LIMIT = 100

const chip = (active: boolean) =>
  `inline-flex min-h-10 items-center rounded-full border px-3 py-1.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${active
    ? 'border-brand bg-brand text-bg'
    : 'border-[var(--od-border)] bg-white text-[var(--od-ink-2)] hover:border-brand'}`

function SearchPageFallback() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="h-10 w-56 rounded-xl bg-gray-100" />
      <div className="mt-3 h-5 w-80 rounded-lg bg-gray-100" />
      <div className="mt-8 h-16 rounded-2xl bg-gray-100" />
      <div className="mt-8 space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-24 rounded-2xl bg-gray-100" />
        ))}
      </div>
    </div>
  )
}

function SectionTitle({ icon, title, count }: { icon: React.ReactNode; title: string; count: number }) {
  return (
    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
      {icon}
      {title}
      <span className="text-sm font-normal text-gray-400">({count})</span>
    </h2>
  )
}

const rowClass =
  'flex items-start justify-between gap-4 bg-white border border-gray-100 hover:border-border hover:shadow-sm rounded-2xl px-5 py-4 transition-all group'

async function SearchPageContent({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const query = parseSearchQuery(params.q)
  const area = parseSearchArea(params.area)
  const kind = parseSearchKind(params.kind)
  const selectedKind = kind === 'group' && !BUY_TOGETHER_ENABLED ? 'all' : kind
  const effectiveQuery = query || area

  const directoryLookup = async () => {
    try {
      const { data, error } = await createPublicClient().rpc('search_directory', { p_query: effectiveQuery, p_limit: SEARCH_LIMIT })
      if (error) throw error
      return { hits: (data ?? []) as Hit[], failed: false }
    } catch {
      return { hits: [] as Hit[], failed: true }
    }
  }

  const [{ hits: directoryHits, failed: searchFailed }, publishedGuides, publicGroups] = effectiveQuery
    ? await Promise.all([
        directoryLookup(),
        getPublishedGuides().catch(() => []),
        BUY_TOGETHER_ENABLED ? getBuyTogetherGroups().catch(() => []) : Promise.resolve([]),
      ])
    : [{ hits: [] as Hit[], failed: false }, [], []]
  const hits = directoryHits.filter((hit) => matchesSearchArea(hit.address, area))

  const listings = hits.filter((hit) => hit.kind === 'listing')
  const items = hits.filter((hit) => hit.kind === 'item')
  const professionals = hits.filter((hit) => hit.kind === 'professional')
  // Only the published guide metadata and existing public group fields are
  // indexed here. Draft notes, group member identities and contact data stay out.
  const guides = publishedGuides.filter((guide) => guide.published &&
    matchesSearchTerms(effectiveQuery, [guide.title, guide.description, guide.category]) &&
    matchesSearchArea(`${guide.title} ${guide.description}`, area)).slice(0, 10)
  const buyingGroups = findMatchingBuyingGroups(publicGroups, effectiveQuery, area)
  const counts = {
    listing: listings.length, item: items.length, professional: professionals.length,
    guide: guides.length, group: buyingGroups.length,
    all: listings.length + items.length + professionals.length + guides.length + buyingGroups.length,
  }
  const totalResults = counts[selectedKind]
  const show = (type: typeof selectedKind) => selectedKind === 'all' || selectedKind === type

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Search {siteConfig.town}</h1>
        <p className="text-gray-500">Businesses, products, local professionals, guides and more. Directory search tolerates spelling mistakes.</p>
      </div>

      <SearchBox query={query} kind={selectedKind} area={area} />
      <nav aria-label="Result types" className="mb-4 flex flex-wrap gap-2">
        {SEARCH_KINDS.filter(({ value }) => value !== 'group' || BUY_TOGETHER_ENABLED).map(({ value, label }) =>
          <Link key={value} href={buildSearchHref(query, value, area)}
            aria-current={selectedKind === value ? 'page' : undefined} className={chip(selectedKind === value)}>
            {label}{effectiveQuery ? ` (${counts[value]})` : ''}
          </Link>
        )}
      </nav>
      <nav aria-label="Search areas" className="mb-5">
        <p className="mb-2 text-xs font-bold text-[var(--od-muted)]">Area</p>
        <div className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap">
          <Link href={buildSearchHref(query, selectedKind)} aria-current={!area ? 'page' : undefined} className={`${chip(!area)} shrink-0`}>All areas</Link>
          {SEARCH_AREAS.map((locality) => (
            <Link key={locality} href={buildSearchHref(query, selectedKind, locality)} aria-current={area === locality ? 'page' : undefined}
              className={`${chip(area === locality)} shrink-0`}>{locality}</Link>
          ))}
        </div>
      </nav>
      <p className="mb-6 text-sm text-brand"><Link href={`/listings?q=${encodeURIComponent([query, area].filter(Boolean).join(' '))}`}>Browse businesses by service or area</Link> · <Link href="/explore">Explore all experiences</Link></p>

      {!effectiveQuery && (
        <div className="text-center py-12">
          <h2 className="text-xl font-bold text-gray-900 mb-2">What are you looking for?</h2>
          <p className="text-gray-500">Type a business name or choose a popular local search.</p>
          <div className="flex flex-wrap justify-center gap-2 mt-6">
            {POPULAR_SEARCHES.map(suggestion => (
              <Link key={suggestion} href={buildSearchHref(suggestion, selectedKind, area)} className={chip(false)}>{suggestion}</Link>
            ))}
          </div>
        </div>
      )}

      {searchFailed && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">Business and professional search is temporarily unavailable. Other matching results are shown when available.</p>}

      {effectiveQuery && !searchFailed && totalResults === 0 && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No results found</h2>
          <p className="text-gray-500 mb-4">
            No matching {selectedKind === 'all' ? 'results' : SEARCH_KINDS.find((entry) => entry.value === selectedKind)?.label.toLowerCase()} {query ? <>for <strong>&ldquo;{query}&rdquo;</strong></> : null} {area ? <>in {area}</> : null}.
          </p>
          <p className="text-sm text-[var(--od-muted)]">Try a shorter word, like &ldquo;cake&rdquo; instead of &ldquo;birthday cake shop&rdquo;.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {(selectedKind !== 'all' || area) && <Link href={buildSearchHref(query)} className={chip(false)}>Clear filters</Link>}
            <Link href="/explore" className={chip(false)}>Browse all experiences</Link>
            <Link href="/listings" className={chip(false)}>Browse businesses</Link>
          </div>
        </div>
      )}

      {effectiveQuery && totalResults > 0 && (
        <div>
          <p role="status" className="text-sm text-gray-500 mb-8">
            <strong>{totalResults}</strong> result{totalResults !== 1 ? 's' : ''}{query ? <> for <strong>&ldquo;{query}&rdquo;</strong></> : null} {area ? <>in {area}</> : null}
            {directoryHits.length === SEARCH_LIMIT ? ' · Showing matches among the first 100 directory results.' : ''}
          </p>

          <div className="space-y-10">
            {show('listing') && listings.length > 0 && (
              <section>
                <SectionTitle icon={<MapPin size={18} className="text-brand" />} title="Businesses" count={listings.length} />
                <div className="space-y-3">
                  {listings.map(listing => (
                    <Link key={listing.listing_id} href={getListingHref(listing.listing_id, listing.subdomain)} className={rowClass}>
                      <div>
                        <h3 className="font-semibold text-gray-900 group-hover:text-brand transition-colors text-sm">{listing.listing_name}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {listing.category}
                          {listing.address ? ` · ${listing.address}` : ''}
                        </p>
                      </div>
                      {listing.rating ? (
                        <span className="text-xs font-semibold bg-yellow-100 text-yellow-700 px-2.5 py-0.5 rounded-full flex-shrink-0">
                          ★ {Number(listing.rating).toFixed(1)}
                        </span>
                      ) : null}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {show('item') && items.length > 0 && (
              <section>
                <SectionTitle icon={<Package size={18} className="text-brand" />} title="Products & services" count={items.length} />
                <div className="space-y-3">
                  {items.map(item => (
                    <Link key={item.item_id} href={`/p/${item.item_id}`} className={rowClass}>
                      <div>
                        <h3 className="font-semibold text-gray-900 group-hover:text-brand transition-colors text-sm">{item.item_name}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">from {item.listing_name}</p>
                      </div>
                      <span className="text-sm font-bold text-gray-900 flex-shrink-0">
                        {item.price_paise != null ? formatPaise(item.price_paise) : 'Ask for price'}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {show('professional') && professionals.length > 0 && (
              <section>
                <SectionTitle icon={<UserRound size={18} className="text-brand" />} title="Professionals" count={professionals.length} />
                <div className="space-y-3">
                  {professionals.map(pro => (
                    <Link key={pro.listing_id} href={buildStandaloneUrl('find', `/p/${pro.listing_id}`)} className={rowClass}>
                      <div>
                        <h3 className="font-semibold text-gray-900 group-hover:text-brand transition-colors text-sm">{pro.listing_name}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {pro.category}
                          {pro.address ? ` · ${pro.address}` : ''}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {show('guide') && guides.length > 0 && (
              <section>
                <SectionTitle icon={<BookOpen size={18} className="text-brand" />} title="Guides" count={guides.length} />
                <div className="space-y-3">
                  {guides.map(guide => (
                    <Link key={guide.slug} href={`/guides/${guide.slug}`} className={rowClass}>
                      <div>
                        <h3 className="font-semibold text-gray-900 group-hover:text-brand text-sm">{guide.title}</h3>
                        <p className="mt-1 text-xs text-gray-500">{guide.category} · {guide.readingMinutes} min read</p>
                        <p className="mt-1 text-sm text-gray-600 line-clamp-2">{guide.description}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {show('group') && buyingGroups.length > 0 && (
              <section>
                <SectionTitle icon={<ShoppingBasket size={18} className="text-brand" />} title="Buying groups" count={buyingGroups.length} />
                <div className="space-y-3">
                  {buyingGroups.map(group => (
                    <Link key={group.id} href={buildStandaloneUrl('buytogether', `/g/${group.id}`)} className={rowClass}>
                      <div>
                        <h3 className="font-semibold text-gray-900 group-hover:text-brand text-sm">{group.title}</h3>
                        <p className="mt-1 text-xs text-gray-500">{group.area} · {group.memberCount} interested · Target {group.target_count}</p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-brand">{group.status === 'negotiating' ? 'Negotiating' : 'View group'}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <Suspense fallback={<SearchPageFallback />}>
      <SearchPageContent {...props} />
    </Suspense>
  )
}
