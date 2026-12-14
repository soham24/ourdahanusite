import assert from 'node:assert/strict'
import test from 'node:test'
import { parseGroup, parseMember, validGroupId, validPhone } from './buy-together'

test('validates Indian mobile numbers', () => {
  assert.equal(validPhone('9876543210'), true)
  assert.equal(validPhone('1234567890'), false)
  assert.equal(validPhone('+919876543210'), false)
})

test('requires explicit contact consent', () => {
  const f = new FormData()
  f.set('name', 'Example Buyer')
  f.set('phone', '9876543210')
  assert.deepEqual(parseMember(f), { error: 'Please accept the contact and privacy notice.' })
  f.set('consent', 'yes')
  assert.deepEqual(parseMember(f), { data: { name: 'Example Buyer', phone: '9876543210', locality: '' } })
})

test('requires meaningful product and area', () => {
  const f = new FormData()
  f.set('category', 'cars')
  f.set('title', 'Honda City')
  f.set('area', 'Dahanu')
  assert.equal('data' in parseGroup(f), true)
  f.set('category', 'unknown')
  assert.equal('error' in parseGroup(f), true)
})

test('rejects invalid group ids', () => {
  assert.equal(validGroupId('not-a-uuid'), false)
  assert.equal(validGroupId('f5e50e0a-251b-45ff-89ea-59ec6fd3b641'), true)
})
