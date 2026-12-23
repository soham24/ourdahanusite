import Link from 'next/link'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ArrowLeft, ArrowRight, Package, Search, Store, Wrench } from 'lucide-react'

import { catalogMrp, catalogPriceLine, formatPaise, isSoldOut } from '@/lib/catalog/catalog'
import { filterMarketplaceItems, marketplaceCategories, marketplaceHref, MARKETPLACE_PAGE_SIZE, normalizeMarketplaceFilters, type MarketplaceItem } from '@/lib/catalog/marketplace'
import { fetchMarketplaceItems } from '@/lib/data/marketplace'
import { siteConfig } from '@/lib/site'

export const metadata: Metadata = {
  title: `Shop local products and services | ${siteConfig.name}`,
  description: `Browse products and services from approved businesses in ${siteConfig.town}. Find local sellers and check how to order or book.`,
}

type ShopProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

function ItemCard({ item }: { item: MarketplaceItem }) {
  const photo = item.image_thumb_url || item.image_url
  const service = item.type === 'service'
  const mrp = catalogMrp(item)
  return (
    <Link href={`/p/${item.id}`} className="od-card group flex min-w-0 flex-col overflow-hidden transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-[var(--od-brand)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--od-surface-soft)]">
        {photo ? <img src={photo} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> :
          <div className="flex h-full items-center justify-center text-[var(--od-muted)]">{service ? <Wrench size={36} aria-hidden /> : <Package size={36} aria-hidden />}</div>}
        <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[var(--od-ink)]">{service ? 'Service' : 'Product'}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
        <p className="truncate text-xs text-[var(--od-muted)]">{item.listing_category ?? 'Other'}</p>
        <h2 className="line-clamp-2 font-bold leading-snug text-[var(--od-ink)] group-hover:text-[var(--od-brand-strong)]">{item.name}</h2>
        <p className="flex items-center gap-1.5 text-sm text-[var(--od-muted)]">
          <Store size={14} aria-hidden className="shrink-0" /><span className="truncate">{item.listing_name}</span>
        </p>
        {item.description && <p className="line-clamp-2 text-xs leading-relaxed text-[var(--od-muted)]">{item.description}</p>}
        <div className="mt-auto pt-1">
          <p className="text-base font-bold text-[var(--od-ink)]">{catalogPriceLine(item)}</p>
          {mrp !== null && mrp > (item.price_paise ?? 0) && <p className="text-xs text-[var(--od-muted)]">MRP <s>{formatPaise(mrp)}</s></p>}
          {isSoldOut(item) && <p className="text-xs font-semibold text-[var(--od-muted)]">Marked sold out</p>}
        </div>
        {/* The detail page already enforces live/test/off shop mode, stock
            and WhatsApp-only items. Never promise checkout from an index. */}
        <span className="flex items-center justify-between gap-1 border-t border-[var(--od-border)] pt-2 text-xs font-semibold text-[var(--od-brand-strong)]">
          View {service ? 'service' : 'product'} <ArrowRight size={14} aria-hidden />
        </span>
      </div>
    </Link>
  )
}

function ShopFallback() {
  return <div className="od-card p-6" role="status">Loading local products and services…</div>
}

async function ShopResults({ searchParams }: ShopProps) {
  const filters = normalizeMarketplaceFilters(await searchParams)
  let items: MarketplaceItem[]
  try {
    items = await fetchMarketplaceItems()
  } catch {
    return <div className="od-card p-6" role="alert">
      <h2 className="font-bold text-[var(--od-ink)]">The shop is temporarily unavailable.</h2>
      <p className="od-muted mt-2 text-sm">Try again shortly, or browse businesses directly.</p>
      <Link href="/listings" className="od-button-secondary mt-4 px-4 py-2.5">Browse businesses</Link>
    </div>
  }
  const categories = marketplaceCategories(items)
  const results = filterMarketplaceItems(items, filters)
  const pageCount = Math.max(1, Math.ceil(results.length / MARKETPLACE_PAGE_SIZE))
  const page = Math.min(filters.page, pageCount)
  const start = (page - 1) * MARKETPLACE_PAGE_SIZE
  const shown = results.slice(start, start + MARKETPLACE_PAGE_SIZE)

  return (
    <div className="space-y-6">
      <form action="/shop" method="get" className="od-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
        <label className="block text-sm font-semibold text-[var(--od-ink)]">
          Search
          <input name="q" type="search" defaultValue={filters.q} maxLength={120}
            placeholder="Cake, honey, photography, business name…" className="od-input mt-1.5 w-full px-3 py-2.5" />
        </label>
        <label className="block text-sm font-semibold text-[var(--od-ink)]">
          Business category
          <select name="category" defaultValue={filters.category} className="od-input mt-1.5 w-full px-3 py-2.5">
            <option value="">All categories</option>
            {filters.category && !categories.includes(filters.category) && <option value={filters.category}>{filters.category}</option>}
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold text-[var(--od-ink)]">
          Item type
          <select name="type" defaultValue={filters.type} className="od-input mt-1.5 w-full px-3 py-2.5">
            <option value="">Products &amp; services</option>
            <option value="product">Products</option>
            <option value="service">Services</option>
          </select>
        </label>
        <button type="submit" className="od-button-primary min-h-11 px-5 py-2.5"><Search size={16} aria-hidden /> Search</button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--od-ink)]" role="status">
          {results.length === 0 ? 'No matching items' : `${start + 1}–${start + shown.length} of ${results.length} ${results.length === 1 ? 'item' : 'items'}`}
        </p>
        {(filters.q || filters.category || filters.type) && <Link href="/shop" className="text-sm font-semibold text-[var(--od-brand-strong)] hover:underline">Clear filters</Link>}
      </div>
      {shown.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {shown.map((item) => <ItemCard key={item.id} item={item} />)}
        </div>
      ) : (
        <div className="od-card p-8 text-center">
          <Package size={34} aria-hidden className="mx-auto text-[var(--od-muted)]" />
          <h2 className="mt-3 text-lg font-bold text-[var(--od-ink)]">{items.length === 0 ? 'No products or services are listed yet' : 'We could not find a match'}</h2>
          <p className="od-muted mt-2 text-sm">{items.length === 0 ? 'Browse local businesses and contact sellers directly.' : 'Try a different keyword or clear your category and item type.'}</p>
          <Link href={items.length === 0 ? '/listings' : '/shop'} className="od-button-secondary mt-4 px-4 py-2.5">{items.length === 0 ? 'Browse businesses' : 'Browse all items'}</Link>
        </div>
      )}
      {pageCount > 1 && (
        <nav aria-label="Marketplace pages" className="flex items-center justify-between gap-3">
          {page > 1 ? <Link href={marketplaceHref(filters, page - 1)} className="od-button-secondary min-h-10 px-3"><ArrowLeft size={15} aria-hidden /> Previous</Link> : <span />}
          <span className="od-muted text-sm">Page {page} of {pageCount}</span>
          {page < pageCount ? <Link href={marketplaceHref(filters, page + 1)} className="od-button-secondary min-h-10 px-3">Next <ArrowRight size={15} aria-hidden /></Link> : <span />}
        </nav>
      )}
    </div>
  )
}

export default function ShopPage({ searchParams }: ShopProps) {
  return (
    <div className="od-page min-h-[80vh] px-4 py-8 md:py-12">
      <div className="od-shell space-y-7">
        <header className="space-y-3">
          <p className="od-eyebrow">Local commerce</p>
          <h1 className="od-section-title text-4xl md:text-5xl">Shop from {siteConfig.town} businesses.</h1>
          <p className="od-muted max-w-2xl leading-relaxed">Explore products and services from approved businesses. Open an item to check the price, stock and ordering options — online checkout where supported, or contact the seller.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/listings" className="od-button-secondary px-4 py-2.5"><Store size={16} aria-hidden /> Browse businesses</Link>
            <Link href="/my-business/products" className="od-button-secondary px-4 py-2.5">Manage your items <ArrowRight size={16} aria-hidden /></Link>
          </div>
        </header>
        <Suspense fallback={<ShopFallback />}><ShopResults searchParams={searchParams} /></Suspense>
      </div>
    </div>
  )
}
