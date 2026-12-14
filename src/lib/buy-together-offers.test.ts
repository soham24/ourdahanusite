import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOffer, parseDecision, formatINR } from './buy-together-offers'

function example() {
  const f = new FormData()
  f.set('dealer_name', 'Palghar Auto Dealer')
  f.set('dealer_location', 'Palghar')
  f.set('dealer_phone', '9876543210')
  f.set('variant', 'Honda Activa 125 disc')
  f.set('price_inr', '98500')
  f.set('reference_price_inr', '105000')
  f.set('inclusions', 'All-inclusive on-road price, RTO, insurance and delivery')
  const tomorrow = new Date(Date.now() + 2 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  f.set('expires_at', tomorrow)
  f.set('consent', 'yes')
  return f
}

test('validates a comparable dealer offer', () => {
  const parsed = parseOffer(example())
  assert.equal('data' in parsed, true)
  if ('data' in parsed) {
    assert.equal(parsed.data.price_inr, 98500)
    assert.equal(parsed.data.reference_price_inr, 105000)
    assert.equal(parsed.data.dealer_phone, '9876543210')
  }
})

test('rejects misleading pricing and omitted quote terms', () => {
  const f = example()
  f.set('price_inr', '0')
  assert.equal('error' in parseOffer(f), true)
  f.set('price_inr', '98500')
  f.set('reference_price_inr', '45000')
  assert.equal('error' in parseOffer(f), true)
  f.delete('reference_price_inr')
  f.set('inclusions', 'none')
  assert.equal('error' in parseOffer(f), true)
})

test('requires dealer declaration and proper expiry', () => {
  const f = example()
  f.delete('consent')
  assert.equal('error' in parseOffer(f), true)
  f.set('consent', 'yes')
  f.set('expires_at', '2020-01-01')
  assert.equal('error' in parseOffer(f), true)
})

test('buyer decisions are limited to two explicit options', () => {
  assert.equal(parseDecision('confirmed'), 'confirmed')
  assert.equal(parseDecision('declined'), 'declined')
  assert.equal(parseDecision('purchased'), null)
})
test('formats prices in INR', () => {
  assert.match(formatINR(98500), /98,500/)
})
