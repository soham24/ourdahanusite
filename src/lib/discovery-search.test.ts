import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { PublicBuyGroup } from './buy-together'
import { buildSearchHref, findMatchingBuyingGroups, matchesSearchArea, matchesSearchTerms, parseRecentSearches, parseSearchArea, parseSearchKind, parseSearchQuery, rememberRecentSearch } from './discovery-search'

test('parses only allowed filters and encodes user query independently from filters', () => {
  assert.equal(parseSearchQuery(['one', 'two']), '')
  assert.equal(parseSearchArea(' bOrDi '), 'Bordi')
  assert.equal(parseSearchArea('unknown'), '')
  assert.equal(parseSearchKind('professional'), 'professional')
  assert.equal(parseSearchKind('invalid'), 'all')
  const url = new URL(buildSearchHref('fish & rice', 'listing', 'Dahanu Road'), 'https://example.com')
  assert.equal(url.searchParams.get('q'), 'fish & rice')
  assert.equal(url.searchParams.get('kind'), 'listing')
  assert.equal(url.searchParams.get('area'), 'Dahanu Road')
})

test('area filters use whole words and exclude unknown locations when active', () => {
  assert.equal(matchesSearchArea('near Bordi, Palghar', 'Bordi'), true)
  assert.equal(matchesSearchArea('Kambordi', 'Bordi'), false)
  assert.equal(matchesSearchArea(null, 'Bordi'), false)
  assert.equal(matchesSearchArea(null, ''), true)
  assert.equal(matchesSearchArea('Dahanu-Road (West)', 'Dahanu Road'), true)
})

test('supplemental content is relevant and all terms are required', () => {
  assert.equal(matchesSearchTerms('chikoo festival', ['Guide to Dahanu Festival', 'Chikoo season']), true)
  assert.equal(matchesSearchTerms('chikoo dentist', ['Guide to chikoo season']), false)
  assert.equal(matchesSearchTerms(' ', ['Anything']), false)
})

function group(overrides: Partial<PublicBuyGroup> = {}): PublicBuyGroup {
  return {
    id: '00000000-0000-0000-0000-000000000001', title: 'Hyundai Creta', category: 'cars', brand: 'Hyundai',
    model: 'Creta', details: 'not indexed', area: 'Dahanu', target_count: 10, status: 'open',
    created_at: '', memberCount: 2, ...overrides,
  }
}

test('only active buying groups with valid public identifiers and matching public fields are found', () => {
  const data = [group(), group({ status: 'pending' }), group({ status: 'closed' }), group({ id: 'bad-id' }), group({ area: 'Bordi' })]
  assert.deepEqual(findMatchingBuyingGroups(data, 'creta', 'Dahanu'), [data[0]])
  assert.deepEqual(findMatchingBuyingGroups(data, 'not indexed', ''), [])
  assert.equal(findMatchingBuyingGroups([group({ status: 'negotiating' })], 'Hyundai', '').length, 1)
})

test('recent searches stay bounded and do not retain likely personal identifiers', () => {
  assert.deepEqual(rememberRecentSearch(['cake', 'Taxi'], 'Cake'), ['Cake', 'Taxi'])
  assert.deepEqual(rememberRecentSearch(['Cake'], 'name@example.com'), ['Cake'])
  assert.deepEqual(rememberRecentSearch(['Cake'], '9876543210'), ['Cake'])
  assert.deepEqual(parseRecentSearches('["Cake","abc@example.com",42,"9876543210"]'), ['Cake'])
  assert.deepEqual(parseRecentSearches('broken'), [])
})
