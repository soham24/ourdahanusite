import test from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import ListingOnboardingPreview from './ListingOnboardingPreview'
import { siteConfig } from '@/lib/site'

test('guest onboarding shows configurable pricing, renewal terms and encoded sign-in return', () => {
  const html = renderToStaticMarkup(<ListingOnboardingPreview currentPrice={750} basePrice={1500} />)
  assert.match(html, /₹750/)
  assert.match(html, /₹1,500/)
  assert.match(html, /\/ year/)
  assert.match(html, /hidden, not deleted/)
  assert.match(html, /href="\/login\?next=%2Flistings%2Fsubmit"/)
  assert.match(html, /No payment is taken when you sign in/)
  assert.match(html, /Illustrative profile preview/)
  assert.match(html, /href="\/listings"/)
  assert.match(html, /href="\/terms"/)
})

test('guest onboarding can show a live public storefront and follows configured price changes', () => {
  const html = renderToStaticMarkup(
    <ListingOnboardingPreview currentPrice={1200} basePrice={1200} sample={{
      id: 'test-id',
      name: 'Example Clinic',
      category: 'Healthcare',
      subdomain: 'example-clinic',
      tagline: 'Local appointment specialists',
    }} />,
  )
  assert.match(html, /₹1,200/)
  assert.doesNotMatch(html, /₹750|Regular fee/)
  assert.match(html, /Live example/)
  assert.match(html, /Example Clinic/)
  assert.ok(html.includes(`href="https://example-clinic.${siteConfig.domain}"`))
  assert.match(html, /View this live storefront/)
})
