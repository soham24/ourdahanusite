'use client'

import { useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { buildSearchHref, parseRecentSearches, POPULAR_SEARCHES, rememberRecentSearch, type SearchKind } from '@/lib/discovery-search'

const STORAGE_KEY = 'ourdahanu:recent-searches'
const CHANGE_EVENT = 'ourdahanu:recent-searches-updated'
const EMPTY = '[]'

function readRecent() {
  try { return sessionStorage.getItem(STORAGE_KEY) || EMPTY } catch { return EMPTY }
}
function writeRecent(queries: string[]) {
  try {
    if (queries.length) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(queries))
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch { /* Search must still work when storage is unavailable. */ }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}
function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener)
  return () => window.removeEventListener(CHANGE_EVENT, listener)
}

export default function SearchBox({ query, kind, area }: { query: string; kind: SearchKind; area: string }) {
  const snapshot = useSyncExternalStore(subscribe, readRecent, () => EMPTY)
  const recent = parseRecentSearches(snapshot)
  const suggestions = [...new Set([...POPULAR_SEARCHES, ...recent])]
  useEffect(() => {
    if (query) writeRecent(rememberRecentSearch(parseRecentSearches(readRecent()), query))
  }, [query])

  return (
    <div className="mb-5">
      <form method="get" action="/search" className="relative">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden />
        <input key={query} type="search" name="q" defaultValue={query} list="local-search-suggestions"
          aria-label="Search businesses, products, services, professionals and guides"
          placeholder="Cake, plumber, insurance, a shop name…"
          maxLength={100}
          className="w-full pl-12 pr-28 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-brand bg-white text-base shadow-sm"
        />
        <datalist id="local-search-suggestions">
          {suggestions.map((suggestion) => <option key={suggestion} value={suggestion} />)}
        </datalist>
        {area && <input type="hidden" name="area" value={area} />}
        {kind !== 'all' && <input type="hidden" name="kind" value={kind} />}
        <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 bg-brand hover:bg-brand-strong text-bg font-semibold px-5 py-2 rounded-xl transition-colors text-sm">
          Search
        </button>
      </form>
      {!query && recent.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--od-muted)]">Recent searches · this tab only</p>
            <button type="button" onClick={() => writeRecent([])} className="text-xs font-semibold text-brand hover:underline">Clear history</button>
          </div>
          <ul className="flex flex-wrap gap-2">
            {recent.map((term) => <li key={term}><Link href={buildSearchHref(term, kind, area)} className="inline-block rounded-full border border-[var(--od-border)] bg-white px-3 py-1.5 text-sm hover:border-brand">{term}</Link></li>)}
          </ul>
        </div>
      )}
    </div>
  )
}
