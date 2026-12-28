import type { CatalogItem } from './types'

export interface MarketplaceItem extends CatalogItem {
  listing_id: string
  listing_name: string
  listing_category: string | null
}

export interface MarketplaceFilters {
  q: string
  category: string
  type: '' | 'product' | 'service'
  page: number
}

export const MARKETPLACE_PAGE_SIZE = 24

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] ?? '' : value ?? '').trim()
}

export function normalizeMarketplaceFilters(params: Record<string, string | string[] | undefined>): MarketplaceFilters {
  const rawPage = Number(firstParam(params.page))
  const type = firstParam(params.type)
  return {
    q: firstParam(params.q).slice(0, 120),
    category: firstParam(params.category).slice(0, 120),
    type: type === 'product' || type === 'service' ? type : '',
    page: Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1,
  }
}

function normalize(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en-IN').trim()
}

export function filterMarketplaceItems(items: readonly MarketplaceItem[], filters: MarketplaceFilters): MarketplaceItem[] {
  const terms = normalize(filters.q).split(/\s+/u).filter(Boolean)
  return items.filter((item) => {
    if (filters.type && filters.type !== item.type) return false
    if (filters.category && filters.category !== (item.listing_category ?? 'Other')) return false
    const text = normalize([item.name, item.description, item.listing_name, item.listing_category, ...item.options.map((option) => option.label)].filter(Boolean).join(' '))
    return terms.every((term) => text.includes(term))
  })
}

export function marketplaceCategories(items: readonly MarketplaceItem[]): string[] {
  return [...new Set(items.map((item) => item.listing_category ?? 'Other'))].sort((a, b) => a.localeCompare(b, 'en-IN'))
}

export function marketplaceHref(filters: MarketplaceFilters, page: number): string {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.category) params.set('category', filters.category)
  if (filters.type) params.set('type', filters.type)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `/shop?${query}` : '/shop'
}
