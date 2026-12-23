import 'server-only'

import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS } from '@/lib/cache-tags'
import { PUBLIC_CONTENT_CACHE } from '@/lib/cache-policy'
import { CATALOG_ITEM_SELECT, toCatalogItem, type CatalogRow } from '@/lib/catalog/catalog'
import type { MarketplaceItem } from '@/lib/catalog/marketplace'
import { readOrThrow } from '@/lib/data/read'
import { createPublicClient } from '@/lib/supabase/public'

type MarketplaceRow = CatalogRow & {
  listing_id: string
  listings: { name: string; category: string | null } | null
}

/** Only public active items belonging to approved listings; never reads payment secrets. */
export async function fetchMarketplaceItems(): Promise<MarketplaceItem[]> {
  'use cache: remote'
  cacheLife(PUBLIC_CONTENT_CACHE)
  // Item edits invalidate recentProducts, listing moderation/category edits
  // invalidate listings. Both affect the marketplace index.
  cacheTag(CACHE_TAGS.recentProducts, CACHE_TAGS.listings)

  if (process.env.NEXT_PHASE === 'phase-production-build' &&
      (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY))) return []
  const supabase = createPublicClient()
  const items: MarketplaceItem[] = []
  const batchSize = 250
  for (let offset = 0; ; offset += batchSize) {
    const data = readOrThrow(await supabase
      .from('listing_products')
      .select(`listing_id, ${CATALOG_ITEM_SELECT}, listings!listing_products_listing_id_fkey!inner(name, category)`)
      .eq('is_active', true)
      .eq('listings.approved', true)
      .order('updated_at', { ascending: false })
      .order('id', { ascending: true })
      .range(offset, offset + batchSize - 1), 'marketplace items')
    const rows = (data ?? []) as unknown as MarketplaceRow[]
    for (const { listings, ...row } of rows) {
      if (!listings) continue
      items.push({ ...toCatalogItem(row), listing_name: listings.name, listing_category: listings.category })
    }
    if (rows.length < batchSize) break
  }
  return items
}
