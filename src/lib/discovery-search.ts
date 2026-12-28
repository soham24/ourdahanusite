import { siteConfig } from '@/lib/site'
import { CATEGORY_LABELS, validGroupId, type PublicBuyGroup } from '@/lib/buy-together'

export const SEARCH_KINDS = [
  { value: 'all', label: 'All results' },
  { value: 'listing', label: 'Businesses' },
  { value: 'item', label: 'Products & services' },
  { value: 'professional', label: 'Professionals' },
  { value: 'guide', label: 'Guides' },
  { value: 'group', label: 'Buying groups' },
] as const
export type SearchKind = (typeof SEARCH_KINDS)[number]['value']

export const SEARCH_AREAS = [siteConfig.town, ...siteConfig.localities] as readonly string[]
export const POPULAR_SEARCHES = ['Cake', 'Plumber', 'Tailor', 'Doctor', 'Restaurant', 'Taxi', 'Insurance', 'Photographer', 'Chikoo', 'Beach', 'Laptop']

export function parseSearchQuery(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 100) : ''
}
export function parseSearchKind(value: unknown): SearchKind {
  return SEARCH_KINDS.find(({ value: kind }) => value === kind)?.value ?? 'all'
}
export function parseSearchArea(value: unknown): string {
  return SEARCH_AREAS.find((area) => typeof value === 'string' && area.toLocaleLowerCase() === value.trim().toLocaleLowerCase()) ?? ''
}

function normalized(value: string) {
  return value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim()
}

/** Match complete location terms; never claim a distance or infer an unknown address. */
export function matchesSearchArea(location: string | null | undefined, area: string) {
  if (!area) return true
  const haystack = ` ${normalized(location ?? '')} `
  return haystack.includes(` ${normalized(area)} `)
}

/** Supplemental content is keyword matched; the existing RPC handles directory typos. */
export function matchesSearchTerms(query: string, fields: Array<string | null | undefined>) {
  const terms = normalized(query).split(' ').filter(Boolean)
  const haystack = normalized(fields.filter(Boolean).join(' '))
  return terms.length > 0 && terms.every((term) => haystack.includes(term))
}

export function findMatchingBuyingGroups(groups: PublicBuyGroup[], query: string, area: string) {
  return groups.filter((group) => validGroupId(group.id) &&
    (group.status === 'open' || group.status === 'negotiating') &&
    matchesSearchArea(group.area, area) &&
    matchesSearchTerms(query, [group.title, group.brand, group.model, group.area, CATEGORY_LABELS[group.category]]))
    .slice(0, 10)
}

export function buildSearchHref(query: string, kind: SearchKind = 'all', area = '') {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (kind !== 'all') params.set('kind', kind)
  if (area) params.set('area', area)
  return `/search${params.size ? `?${params.toString()}` : ''}`
}

/** Recent searches only for the current browser tab, not an account-wide history. */
export function rememberRecentSearch(previous: string[], query: string): string[] {
  const clean = parseSearchQuery(query)
  // Don't retain likely private identifiers (phone, email, URLs or long references).
  if (!clean || clean.length > 60 || /[@:/]|\d{4,}/.test(clean)) return previous.slice(0, 5)
  return [clean, ...previous.filter((item) => normalized(item) !== normalized(clean))].slice(0, 5)
}

export function parseRecentSearches(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter((item): item is string => typeof item === 'string' && item.length > 0 &&
      item.length <= 60 && !/[@:/]|\d{4,}/.test(item)).slice(0, 5)
  } catch {
    return []
  }
}
