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

// Social sharing and target milestone regression coverage. Only explicit,
// active/public aggregate data is ever used to make a shareable card.
import { eligibleMilestoneRecipients, getShareableGroup, groupPhase, groupProgress, groupShareDescription, groupShareText, groupShareUrls } from './buy-together-sharing'
import type { PublicBuyGroup } from './buy-together'

const exampleGroup = {
  id: 'f5e50e0a-251b-45ff-89ea-59ec6fd3b641',
  title: 'Honda City',
  category: 'cars',
  area: 'Dahanu',
  target_count: 10,
  memberCount: 2,
  status: 'open',
  brand: 'Honda',
  model: 'City',
  details: 'Private-like example text must not be shared',
  created_at: '',
} satisfies PublicBuyGroup

test('shareable card accepts active groups only and whitelists public aggregate fields', () => {
  const accidentalPrivateData = { ...exampleGroup, created_by: 'private-creator', members: ['private-member@example.com'] }
  const card = getShareableGroup(accidentalPrivateData)!
  assert.deepEqual(Object.keys(card).sort(), ['area', 'category', 'id', 'memberCount', 'status', 'target_count', 'title'].sort())
  assert.match(groupShareText(card), /2\/10 interested buyers/)
  assert.match(groupShareDescription(card), /2 of 10 interested buyers/)
  assert.doesNotMatch(JSON.stringify(card), /private-member|private-creator|Private-like/)
  assert.equal(getShareableGroup({ ...exampleGroup, status: 'pending' }), null)
  assert.equal(getShareableGroup({ ...exampleGroup, status: 'closed' }), null)
  assert.equal(getShareableGroup(null), null)
  assert.ok(getShareableGroup({ ...exampleGroup, status: 'negotiating' }))
  assert.match(groupShareUrls(card.id).url, /\/g\/f5e50e0a/)
  assert.match(groupShareUrls(card.id).image, /\/api\/buy-together\/social-image\/v1\/f5e50e0a/)
})

test('progress reflects live count and does not promise a deal or overfill the bar', () => {
  assert.deepEqual(groupProgress(2, 10), { remaining: 8, percent: 20, label: '8 more buyers to reach the target' })
  assert.deepEqual(groupProgress(10, 10), { remaining: 0, percent: 100, label: 'Target reached' })
  assert.equal(groupProgress(12, 10).percent, 100)
  assert.equal(groupProgress(9, 10).label, '1 more buyer to reach the target')
  assert.equal(groupPhase('open', 10, 10).label, 'Target reached')
  assert.equal(groupPhase('negotiating', 2, 10).label, 'Negotiating')
  assert.match(groupPhase('open', 10, 10).description, /no discount is guaranteed/i)
  assert.doesNotMatch(groupShareText({ ...exampleGroup, status: 'negotiating' }), /Join free/)
})

test('milestone emails only select explicit, unsent, unclaimed opt-ins', () => {
  const staleBefore = '2026-12-23T06:00:00Z'
  const members = [
    { id: 'existing', notified_at: null, notification_claimed_at: null },
    { id: 'unopted', milestone_email_opt_in: false, notified_at: null, notification_claimed_at: null },
    { id: 'opted-in', milestone_email_opt_in: true, notified_at: null, notification_claimed_at: null },
    { id: 'sent', milestone_email_opt_in: true, notified_at: '2026-12-22T12:00:00Z', notification_claimed_at: null },
    { id: 'stale', milestone_email_opt_in: true, notified_at: null, notification_claimed_at: '2026-12-23T05:00:00Z' },
    { id: 'claimed', milestone_email_opt_in: true, notified_at: null, notification_claimed_at: '2026-12-23T06:15:00Z' },
  ]
  assert.deepEqual(eligibleMilestoneRecipients(members, staleBefore).map(m => m.id), ['opted-in', 'stale'])
})

test('additive milestone preference migration defaults existing and new rows off', async () => {
  const { PGlite } = await import('@electric-sql/pglite')
  const { readFile } = await import('node:fs/promises')
  const db = new PGlite()
  try {
    await db.exec("CREATE TABLE public.buy_together_members (user_id text PRIMARY KEY); INSERT INTO public.buy_together_members VALUES ('existing');")
    const migration = await readFile(new URL('../../supabase/migrations/20261223064301_buy_together_milestone_opt_in.sql', import.meta.url), 'utf8')
    await db.exec(migration)
    await db.exec("INSERT INTO public.buy_together_members (user_id) VALUES ('new'); INSERT INTO public.buy_together_members (user_id,milestone_email_opt_in) VALUES ('opted-in',true);")
    assert.deepEqual((await db.query('SELECT user_id FROM public.buy_together_members WHERE milestone_email_opt_in IS TRUE')).rows, [{ user_id: 'opted-in' }])
    await db.exec("UPDATE public.buy_together_members SET milestone_email_opt_in=false WHERE user_id='opted-in';")
    assert.deepEqual((await db.query('SELECT user_id FROM public.buy_together_members WHERE milestone_email_opt_in IS TRUE')).rows, [])
  } finally {
    await db.close()
  }
})

test('group progress card renderer produces a real 1200×630 PNG', async () => {
  const { createBuyingGroupProgressImage } = await import('./buy-together-progress-image')
  const response = createBuyingGroupProgressImage(getShareableGroup(exampleGroup)!)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /image\/png/)
  const png = Buffer.from(await response.arrayBuffer())
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
  assert.equal(png.readUInt32BE(16), 1200)
  assert.equal(png.readUInt32BE(20), 630)
})
