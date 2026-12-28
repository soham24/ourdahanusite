import assert from 'node:assert/strict'
import test from 'node:test'

import { emergency } from '../content/local'
import { currentEmergencyAlerts, type EmergencyAlert } from './emergency-alerts'

const now = Date.parse('2026-12-23T06:30:00Z')
const notice = (id: string, changes: Partial<EmergencyAlert> = {}): EmergencyAlert => ({
  id,
  title: 'Community notice',
  description: null,
  severity: 'info',
  active: true,
  expires_at: null,
  created_at: '2026-12-22T06:00:00Z',
  ...changes,
})

test('community notices prioritise critical then warning and info, newest within severity', () => {
  const notices = [notice('info'), notice('old-warning', { severity: 'warning' }), notice('critical', { severity: 'critical' }), notice('new-warning', { severity: 'warning', created_at: '2026-12-23T06:00:00Z' })]
  assert.deepEqual(currentEmergencyAlerts(notices, now).map(a => a.id), ['critical', 'new-warning', 'old-warning', 'info'])
  assert.equal(notices[0].id, 'info', 'input order is not mutated')
})

test('resolved, missing-active, expired and malformed expiry notices are excluded; future expiry remains', () => {
  const notices = [notice('inactive', { active: false }), notice('unknown', { active: null }), notice('expired', { expires_at: '2026-12-23T06:29:59Z' }), notice('boundary', { expires_at: '2026-12-23T06:30:00Z' }), notice('bad', { expires_at: 'unknown' }), notice('future', { expires_at: '2026-12-23T06:30:01Z' })]
  assert.deepEqual(currentEmergencyAlerts(notices, now).map(a => a.id), ['future'])
  assert.deepEqual(currentEmergencyAlerts(notices, now + 1000), [])
})

test('112 is first and local numbers and official resource links include review provenance', () => {
  assert.equal(emergency.national[0].number, '112')
  assert.ok(emergency.national.some(c => c.number === '108'))
  assert.ok(emergency.national.some(c => c.number === '1077'))
  assert.equal(emergency.sourcesCheckedOn, '2026-12-23')
  assert.ok(emergency.local.some(c => c.number === '02525-297474'))
  for (const contact of [...emergency.national, ...emergency.local]) {
    assert.match(contact.source.url, /^https:\/\//)
    assert.ok(contact.source.label)
  }
  assert.ok(emergency.officialAlerts.some(link => link.url === 'https://sachet.ndma.gov.in/'))
})
