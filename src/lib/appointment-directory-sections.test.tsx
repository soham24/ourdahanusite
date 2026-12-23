import test from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import DirectoryList from '@/app/appointments/DirectoryList'
import type { AppointmentDirectoryEntry } from './data/appointment-directory'
import { groupAppointmentDirectoryEntries } from './appointment-directory-sections'

const example: AppointmentDirectoryEntry = {
  listingId: 'example-id',
  name: 'Example',
  subdomain: 'example',
  category: 'Clinic',
  imageUrl: null,
  bookingFee: 100,
  nextSlots: [{ date: '2026-12-24', start: '09:30' }],
  hasAvailability: true,
  hoursSet: true,
}

const available = { ...example, name: 'Online Clinic' }
const schedule = {
  ...example,
  listingId: 'schedule-id',
  name: 'Busy Clinic',
  subdomain: 'busy-clinic',
  hasAvailability: false,
  nextSlots: [],
}
const contact = {
  ...example,
  listingId: 'contact-id',
  name: 'Call First',
  subdomain: null,
  hoursSet: false,
  hasAvailability: false,
  nextSlots: [],
}

test('separates available booking links, configured schedules and contact-only businesses', () => {
  const groups = groupAppointmentDirectoryEntries([contact, schedule, available])
  assert.deepEqual(groups.available, [available])
  assert.deepEqual(groups.schedule, [schedule])
  assert.deepEqual(groups.contact, [contact])
})

test('does not advertise slots as bookable if the listing cannot route to a booking page', () => {
  const missingSubdomain = { ...available, subdomain: null }
  const missingHours = { ...available, hoursSet: false }
  assert.deepEqual(groupAppointmentDirectoryEntries([missingSubdomain, missingHours]).contact, [
    missingSubdomain,
    missingHours,
  ])
})

test('directory presents real online slots first, accurate counts, and contact-only fallback links', () => {
  const html = renderToStaticMarkup(<DirectoryList entries={[contact, schedule, available]} />)
  assert.match(html, /<strong>1<\/strong> available to book online/)
  assert.match(html, /<strong>1<\/strong> without open slots/)
  assert.match(html, /<strong>1<\/strong> contact to book/)
  assert.ok(html.indexOf('Online Clinic') < html.indexOf('Busy Clinic'))
  assert.ok(html.indexOf('Busy Clinic') < html.indexOf('Call First'))
  assert.match(html, /href="\/appointments\/example"/)
  assert.match(html, /href="\/appointments\/busy-clinic"/)
  assert.match(html, /https?:\/\/[^"]+\/listings\/contact-id"/)
  assert.match(html, /Contact the business for availability and fees/)
  assert.equal((html.match(/₹100 to book/g) ?? []).length, 2)
})

test('contact-only directory does not imply a business is bookable/free', () => {
  const html = renderToStaticMarkup(<DirectoryList entries={[{ ...contact, bookingFee: 0 }]} />)
  assert.match(html, /No online slots currently shown/)
  assert.match(html, /Contact directly to book/)
  assert.doesNotMatch(html, /Free to book|>Book a slot</)
})
