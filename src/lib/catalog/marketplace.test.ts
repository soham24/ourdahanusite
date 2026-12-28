import assert from 'node:assert/strict'
import test from 'node:test'

import { filterMarketplaceItems, marketplaceCategories, marketplaceHref, normalizeMarketplaceFilters, type MarketplaceItem } from './marketplace'
import { catalogQualityIssues } from './quality'

function item(overrides: Partial<MarketplaceItem> = {}): MarketplaceItem {
  return { id: 'a', listing_id: 's1', listing_name: 'Local Farm', listing_category: 'Food', type: 'product', name: 'Honey', description: 'Raw forest honey', price_paise: 15000, price_note: null, quantity_in_stock: null, image_url: 'https://images.example.org/honey.jpg', image_thumb_url: null, image_aspect: 'square', sort_order: 0, options: [], ...overrides }
}
const rows = [item(), item({ id: 'b', name: 'Photography', type: 'service', listing_category: 'Digital', listing_name: 'Kiran Photos', description: null }), item({ id: 'c', name: 'मध', listing_category: null })]

test('marketplace filters search across item, category and seller independently of pagination', () => {
  assert.deepEqual(filterMarketplaceItems(rows, normalizeMarketplaceFilters({ q: 'raw farm' })).map((row) => row.id), ['a', 'c'])
  assert.deepEqual(filterMarketplaceItems(rows, normalizeMarketplaceFilters({ q: 'kiran', type: 'service', category: 'Digital' })).map((row) => row.id), ['b'])
  assert.deepEqual(filterMarketplaceItems(rows, normalizeMarketplaceFilters({ q: 'मध' })).map((row) => row.id), ['c'])
  assert.deepEqual(filterMarketplaceItems(rows, normalizeMarketplaceFilters({ type: 'service', category: 'Food' })), [])
})

test('category filters are stable and pagination preserves parameters', () => {
  assert.deepEqual(marketplaceCategories(rows), ['Digital', 'Food', 'Other'])
  assert.deepEqual(normalizeMarketplaceFilters({ q: ['honey', 'ignore'], page: '-3', type: 'bad' }), { q: 'honey', page: 1, category: '', type: '' })
  assert.equal(marketplaceHref(normalizeMarketplaceFilters({ q: 'a & b', type: 'service' }), 2), '/shop?q=a+%26+b&type=service&page=2')
})

test('flags incomplete existing rows without mutating or guessing their name', () => {
  const existing = item({ name: '200/-', description: null, image_url: null })
  assert.deepEqual(catalogQualityIssues(existing), ['Name the actual product or service', 'Add a useful description', 'Add a clear photo'])
  assert.equal(existing.name, '200/-')
  assert.deepEqual(catalogQualityIssues(item()), [])
})
