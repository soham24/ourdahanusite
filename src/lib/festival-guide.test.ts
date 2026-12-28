import assert from 'node:assert/strict'
import test from 'node:test'
import { access } from 'node:fs/promises'

import { getGuideBySlug } from './guides'

test('published festival, seasonal and weekend guides link to current organizer schedule', async () => {
  for (const slug of ['dahanu-festival-calendar', 'chikoo-season-in-dahanu', 'dahanu-weekend-stay-eat-cost']) {
    const guide = await getGuideBySlug(slug)
    assert.ok(guide, `${slug} is published`)
    assert.match(guide.html, /15–17 January(?:<\/strong>, Bordi)?/)
    assert.match(guide.html, /href="https:\/\/www\.globalkokan\.org\/events\.html"/)
    assert.doesNotMatch(guide.html, /chikoofestival\.com/)
    if (slug !== 'dahanu-weekend-stay-eat-cost') {
      assert.match(guide.html, /12 noon to 10 pm/)
      assert.match(guide.body, /confirm|verify/i)
    }
  }
})

test('festival stall poster and its stated enquiry numbers remain available without a dead booking URL', async () => {
  const guide = await getGuideBySlug('dahanu-festival-calendar')
  assert.ok(guide)
  assert.match(guide.html, /src="\/guides\/chikoo-festival-2027-stall-bookings\.jpg"/)
  await access('public/guides/chikoo-festival-2027-stall-bookings.jpg')
  assert.match(guide.html, /9769893132/)
  assert.match(guide.html, /9769853132/)
  assert.match(guide.html, /href="https:\/\/www\.globalkokan\.org\/contact\.html"/)
})
