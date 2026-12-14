// Browser smoke test: `npm run test:e2e`.
//
// Runs against a site already serving on BASE_URL (default
// http://localhost:3000) backed by the local Supabase from `npm run setup`,
// whose sample data and email inbox it relies on. CI does exactly that in
// .github/workflows/e2e.yml.
//
// It catches what unit tests cannot: a page that crashes or fails to
// hydrate, business-subdomain routing, and the sign-in round trip. Both
// hydration and routing broke in ways no unit test noticed before.
import { chromium } from 'playwright'

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const INBOX = process.env.INBOX_URL || 'http://127.0.0.1:54324'
const ADMIN = process.env.E2E_ADMIN_EMAIL || 'admin@example.com'
const BUY_TOGETHER = process.env.NEXT_PUBLIC_BUY_TOGETHER_ENABLED === 'true'
const PAGES = ['/', '/listings', '/guides', '/emergency', '/jobs', '/search', '/about']

const failures = []
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}

const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {},
)
const page = await browser.newPage()

// React reports a hydration mismatch through console.error (in production as
// "Minified React error #418/#423/#425"); a thrown error is a pageerror.
let pageErrors = []
page.on('pageerror', (error) => pageErrors.push(error.message))
page.on('console', (message) => {
  if (message.type() === 'error' && /Hydration|hydrat|Minified React error #(418|423|425)/i.test(message.text())) {
    pageErrors.push(message.text())
  }
})

// Wait for `load`, then give hydration time to finish. Not 'networkidle':
// signed-in pages keep polling (the notification bell), so the network never
// goes quiet and the wait times out.
const SETTLE_MS = 2_000

async function visit(url, label) {
  pageErrors = []
  const response = await page.goto(url, { waitUntil: 'load' })
  await page.waitForTimeout(SETTLE_MS)
  check(response?.status() === 200, `${label}: HTTP ${response?.status()}`)
  check(pageErrors.length === 0, `${label}: no page or hydration errors${pageErrors.length ? ` (${pageErrors[0].slice(0, 160)})` : ''}`)
}

// ── Signed out ───────────────────────────────────────────────────────────
for (const path of PAGES) await visit(`${BASE}${path}`, `signed out ${path}`)
check(await page.locator('text=Sign In').first().isVisible(), 'signed out: navbar offers Sign In')

// A business subdomain serves that business's page (src/proxy.ts).
// Chromium resolves *.localhost to the loopback address by itself.
const subdomainBase = BASE.replace('://localhost', '://seaside-thali.localhost')
await visit(`${subdomainBase}/`, 'business subdomain')
check(await page.locator('text=Seaside Thali House').first().isVisible(), 'business subdomain shows that business')

// ── Buy Together (on for disposable local E2E only) ────────────────────
if (BUY_TOGETHER) {
  await visit(`${BASE}/buy-together`, 'Buy Together public board')
  check(await page.locator('text=More buyers.').first().isVisible(), 'Buy Together public headline')
  const buyHost = BASE.replace('://localhost', '://buytogether.localhost')
  await visit(`${buyHost}/`, 'Buy Together standalone subdomain')
  check(await page.locator('text=More buyers.').first().isVisible(), 'Buy Together standalone routing')
  await visit(`${BASE}/buy-together/new`, 'Buy Together login gate')
  check(await page.locator('text=Sign in to start a group').first().isVisible(), 'Buy Together requires authentication')
}

// ── Sign in through the local inbox ──────────────────────────────────────
await fetch(`${INBOX}/api/v1/messages`, { method: 'DELETE' })
await page.goto(`${BASE}/login?next=/admin`)
await page.fill('#local-email', ADMIN)
await page.click('text=Send link')
await page.locator('text=Sent. Open').waitFor({ timeout: 15_000 })

let link
for (let attempt = 0; attempt < 30 && !link; attempt++) {
  const list = await (await fetch(`${INBOX}/api/v1/messages`)).json()
  const message = list.messages?.find((m) => m.To?.some((to) => to.Address === ADMIN))
  if (message) {
    const full = await (await fetch(`${INBOX}/api/v1/message/${message.ID}`)).json()
    link = (full.HTML || full.Text).match(/https?:\/\/[^"\s<>]+verify[^"\s<>]*/)?.[0]?.replace(/&amp;/g, '&')
  }
  if (!link) await new Promise((resolve) => setTimeout(resolve, 500))
}
check(Boolean(link), 'sign-in: magic link arrived in the local inbox')

if (link) {
  await page.goto(link, { waitUntil: 'load' })
  await page.locator("text=Today's control room").first().waitFor({ timeout: 15_000 }).catch(() => {})
  check(new URL(page.url()).pathname === '/admin', `sign-in: landed on /admin (got ${new URL(page.url()).pathname})`)
  check(await page.locator('text=Today\'s control room').first().isVisible(), 'sign-in: admin dashboard renders')

  // ── Signed in ──────────────────────────────────────────────────────────
  for (const path of [...PAGES, '/admin', '/profile']) await visit(`${BASE}${path}`, `signed in ${path}`)
  check(await page.locator('text=Sign out').first().isVisible(), 'signed in: navbar offers Sign out')

  if (BUY_TOGETHER) {
    await visit(`${BASE}/buy-together/new`, 'signed in Buy Together create form')
    await page.locator('input[name="title"]').fill('E2E Honda City bulk purchase')
    await page.locator('select[name="category"]').selectOption('cars')
    await page.locator('input[name="name"]').fill('E2E Buyer')
    await page.locator('input[name="phone"]').fill('9876543210')
    await page.locator('input[name="consent"]').check()
    await page.getByRole('button', { name: /Create request & join/ }).click()
    // Next.js may update the URL before the server component finishes streaming.
    // Wait for the destination's actual content, not just its new address.
    await page.waitForURL(new RegExp('/buy-together/g/[0-9a-f-]{36}.first().waitFor({ state: 'visible', timeout: 15_000 })
    check(await page.getByText('Awaiting admin review').first().isVisible(), 'new buying group pending moderation')
    await page.getByText('1 interested buyers').first().waitFor({ state: 'visible', timeout: 15_000 })
    check(await page.getByText('1 interested buyers').first().isVisible(), 'creator counted once')

    await visit(`${BASE}/admin/buy-together`, 'admin Buy Together dashboard')
    check(await page.getByText('E2E Honda City bulk purchase').first().isVisible(), 'admin sees group')
    check(await page.getByText('E2E Buyer').first().isVisible().catch(() => false) === false, 'buyer list closed by default')
    await page.getByText('Private buyer list').first().click()
    check(await page.getByText('E2E Buyer').first().isVisible(), 'admin can read private buyer details')
    await page.locator('select[name="status"]').first().selectOption('open')
    await page.getByRole('button', { name: 'Save' }).first().click()
    await page.getByText('Status updated.').first().waitFor({ timeout: 15_000 })
    await visit(`${BASE}/buy-together`, 'approved Buy Together group board')
    check(await page.getByText('E2E Honda City bulk purchase').first().isVisible(), 'approved group is public')
    const groupHref = await page.locator('a[href^="/buy-together/g/"]').filter({ hasText: 'E2E Honda City bulk purchase' }).first().getAttribute('href')
    check(Boolean(groupHref), 'approved group has a detail link')
    if (groupHref) {
      // A click should immediately show feedback and then display the
      // destination, rather than leave the card looking unresponsive.
      const card = page.locator(`a[href="${groupHref}"]`)
      check(await card.isVisible(), 'buying group card is clickable')
      await card.click()
      await page.waitForURL(url => url.pathname === groupHref, { timeout: 20_000 })
      await page.getByRole('heading', { name: 'E2E Honda City bulk purchase' }).waitFor({ state: 'visible', timeout: 15_000 })
      check(await page.getByRole('heading', { name: 'E2E Honda City bulk purchase' }).isVisible(), 'click opens group detail')
      await page.getByText('1 interested buyers').first().waitFor({ state: 'visible', timeout: 15_000 })
      check(await page.getByText('1 interested buyers').first().isVisible(), 'group progress count visible on detail')

      await visit(`${BASE}${groupHref}/offer`, 'dealer offer submission form')
      await page.locator('input[name="dealer_name"]').fill('E2E Palghar Motors')
      await page.locator('input[name="dealer_location"]').fill('Palghar')
      await page.locator('input[name="dealer_phone"]').fill('9876543210')
      await page.locator('input[name="variant"]').fill('Honda City V manual')
      await page.locator('input[name="price_inr"]').fill('980000')
      await page.locator('input[name="reference_price_inr"]').fill('1020000')
      await page.locator('textarea[name="inclusions"]').fill('Final on-road price including insurance, taxes, RTO and standard manufacturer warranty.')
      await page.locator('input[name="consent"]').check()
      await page.getByRole('button', { name: 'Submit quotation for admin review' }).click()
      await page.waitForURL(new RegExp('/buy-together/g/[0-9a-f-]{36}$'), { timeout: 15_000 })
      await page.getByText('Your dealer submission:').first().waitFor({ state: 'visible', timeout: 15_000 })
      check(await page.getByText('Your dealer submission:').first().isVisible(), 'seller sees pending quote status')
      check(!(await page.getByText('E2E Palghar Motors', { exact: true }).first().isVisible().catch(() => false)), 'pending quote is not publicly listed')
      await visit(`${BASE}/admin/buy-together`, 'admin dealer quote moderation')
      await page.getByText('Dealer quotations').first().click()
      check(await page.getByText('E2E Palghar Motors', { exact: true }).first().isVisible(), 'admin sees submitted dealer quote')
      await page.getByRole('button', { name: 'Approve quote' }).first().click()
      await page.getByText('Offer approved and visible to buyers.').first().waitFor({ timeout: 15_000 })
      await visit(`${BASE}${groupHref}`, 'approved quote and buyer confirmation')
      check(await page.getByText('E2E Palghar Motors', { exact: true }).first().isVisible(), 'approved offer visible')
      await page.getByRole('button', { name: "I’d buy at this price" }).first().click()
      await page.getByRole('button', { name: /I would buy at this price/ }).first().waitFor({ timeout: 15_000 })
      await visit(`${BASE}/admin/buy-together`, 'admin buyer response tally')
      await page.getByText('Dealer quotations').first().click()
      check(await page.getByText('1 buyer confirmations').first().isVisible(), 'private buyer response recorded')
    }

  }
}

await browser.close()
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`)
  process.exit(1)
}
console.log('\nAll checks passed.')
), { timeout: 15_000 })
    await page.getByText('Awaiting admin review').first().waitFor({ state: 'visible', timeout: 15_000 })
    check(await page.getByText('Awaiting admin review').first().isVisible(), 'new buying group pending moderation')
    await page.getByText('1 interested buyers').first().waitFor({ state: 'visible', timeout: 15_000 })
    check(await page.getByText('1 interested buyers').first().isVisible(), 'creator counted once')

    await visit(`${BASE}/admin/buy-together`, 'admin Buy Together dashboard')
    check(await page.getByText('E2E Honda City bulk purchase').first().isVisible(), 'admin sees group')
    check(await page.getByText('E2E Buyer').first().isVisible().catch(() => false) === false, 'buyer list closed by default')
    await page.getByText('Private buyer list').first().click()
    check(await page.getByText('E2E Buyer').first().isVisible(), 'admin can read private buyer details')
    await page.locator('select[name="status"]').first().selectOption('open')
    await page.getByRole('button', { name: 'Save' }).first().click()
    await page.getByText('Status updated.').first().waitFor({ timeout: 15_000 })
    await visit(`${BASE}/buy-together`, 'approved Buy Together group board')
    check(await page.getByText('E2E Honda City bulk purchase').first().isVisible(), 'approved group is public')
    const groupHref = await page.locator('a[href^="/buy-together/g/"]').filter({ hasText: 'E2E Honda City bulk purchase' }).first().getAttribute('href')
    check(Boolean(groupHref), 'approved group has a detail link')
    if (groupHref) {
      // A click should immediately show feedback and then display the
      // destination, rather than leave the card looking unresponsive.
      const card = page.locator(`a[href="${groupHref}"]`)
      check(await card.isVisible(), 'buying group card is clickable')
      await card.click()
      await page.waitForURL(url => url.pathname === groupHref, { timeout: 20_000 })
      await page.getByRole('heading', { name: 'E2E Honda City bulk purchase' }).waitFor({ state: 'visible', timeout: 15_000 })
      check(await page.getByRole('heading', { name: 'E2E Honda City bulk purchase' }).isVisible(), 'click opens group detail')
      await page.getByText('1 interested buyers').first().waitFor({ state: 'visible', timeout: 15_000 })
      check(await page.getByText('1 interested buyers').first().isVisible(), 'group progress count visible on detail')

      await visit(`${BASE}${groupHref}/offer`, 'dealer offer submission form')
      await page.locator('input[name="dealer_name"]').fill('E2E Palghar Motors')
      await page.locator('input[name="dealer_location"]').fill('Palghar')
      await page.locator('input[name="dealer_phone"]').fill('9876543210')
      await page.locator('input[name="variant"]').fill('Honda City V manual')
      await page.locator('input[name="price_inr"]').fill('980000')
      await page.locator('input[name="reference_price_inr"]').fill('1020000')
      await page.locator('textarea[name="inclusions"]').fill('Final on-road price including insurance, taxes, RTO and standard manufacturer warranty.')
      await page.locator('input[name="consent"]').check()
      await page.getByRole('button', { name: 'Submit quotation for admin review' }).click()
      await page.waitForURL(new RegExp('/buy-together/g/[0-9a-f-]{36}$'), { timeout: 15_000 })
      await page.getByText('Your dealer submission:').first().waitFor({ state: 'visible', timeout: 15_000 })
      check(await page.getByText('Your dealer submission:').first().isVisible(), 'seller sees pending quote status')
      check(!(await page.getByText('E2E Palghar Motors', { exact: true }).first().isVisible().catch(() => false)), 'pending quote is not publicly listed')
      await visit(`${BASE}/admin/buy-together`, 'admin dealer quote moderation')
      await page.getByText('Dealer quotations').first().click()
      check(await page.getByText('E2E Palghar Motors', { exact: true }).first().isVisible(), 'admin sees submitted dealer quote')
      await page.getByRole('button', { name: 'Approve quote' }).first().click()
      await page.getByText('Offer approved and visible to buyers.').first().waitFor({ timeout: 15_000 })
      await visit(`${BASE}${groupHref}`, 'approved quote and buyer confirmation')
      check(await page.getByText('E2E Palghar Motors', { exact: true }).first().isVisible(), 'approved offer visible')
      await page.getByRole('button', { name: "I’d buy at this price" }).first().click()
      await page.getByRole('button', { name: /I would buy at this price/ }).first().waitFor({ timeout: 15_000 })
      await visit(`${BASE}/admin/buy-together`, 'admin buyer response tally')
      await page.getByText('Dealer quotations').first().click()
      check(await page.getByText('1 buyer confirmations').first().isVisible(), 'private buyer response recorded')
    }

  }
}

await browser.close()
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`)
  process.exit(1)
}
console.log('\nAll checks passed.')
