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

// Marketplace reads approved active items, links to the real item route and
// keeps hidden/unapproved items out, even when searching directly.
await visit(`${BASE}/shop`, 'marketplace')
check(await page.getByRole('heading', { name: 'Sample Thali Meal' }).isVisible(), 'marketplace shows published products')
check(await page.getByRole('heading', { name: 'Sample Maths Tuition' }).isVisible(), 'marketplace shows published services')
check(await page.getByText('Hidden sample catalogue item').count() === 0, 'marketplace hides inactive items')
check(await page.getByText('Unapproved sample catalogue item').count() === 0, 'marketplace hides unapproved businesses')
await page.getByRole('searchbox').fill('Sample Thali')
await page.getByRole('button', { name: 'Search', exact: true }).click()
await page.waitForURL(url => url.pathname === '/shop' && url.searchParams.get('q') === 'Sample Thali', { timeout: 15000 })
// The URL updates before the old partial-render tree has been removed. Reload
// the filtered URL to verify the query survives navigation, then check rendered
// visible results rather than matching duplicate hidden streaming nodes.
await visit(page.url(), 'marketplace filtered URL')
const filteredCount = page.getByRole('status').filter({ hasText: /^1–1 of 1 item$/ }).first()
await filteredCount.waitFor({ state: 'visible', timeout: 15000 })
check(await filteredCount.isVisible(), 'marketplace shows exactly one filtered item')
check(await page.getByRole('heading', { name: 'Sample Maths Tuition', exact: true }).count() === 0, 'marketplace query filters results')
await page.getByRole('link', { name: /Sample Thali Meal/ }).click()
await page.getByRole('heading', { name: 'Sample Thali Meal', level: 1 }).waitFor({ state: 'visible', timeout: 15000 })
check(await page.getByRole('link', { name: 'Order on WhatsApp' }).isVisible(), 'product detail keeps WhatsApp-only seller order action')

// Confirm the public onboarding preview is visible before any sign-in.
await visit(`${BASE}/listings/submit`, 'business onboarding preview')
check(await page.getByRole('heading', { name: /Give your business a home/ }).isVisible(), 'onboarding explains the listing before login')
check(await page.getByText('Annual listing fee', { exact: true }).isVisible(), 'onboarding shows annual pricing')
await page.getByRole('link', { name: 'Sign in to create your listing' }).click()
await page.getByRole('heading', { name: 'Sign in to create your business listing' }).waitFor({ state: 'visible' })
check(new URL(page.url()).searchParams.get('next') === '/listings/submit', 'onboarding preserves the return to listing form')

// Emergency information never implies that an empty community notice list is an official all-clear.
await visit(`${BASE}/emergency`, 'official emergency information')
check(await page.locator('a[href="tel:112"]').first().isVisible(), 'emergency page offers unified 112 number')
check(await page.getByText('All clear.', { exact: false }).count() === 0, 'emergency page does not promise an all-clear')
check(await page.getByText('Contact information checked against published sources', { exact: false }).isVisible(), 'emergency contact review date is visible')
await visit(`${BASE}/appointments`, 'appointment directory')
check(await page.getByRole('heading', { name: 'Book a slot, skip the queue.' }).isVisible(), 'appointment directory is accessible')

// ── Grouped business discovery, Explore and universal search ───────────────
await visit(`${BASE}/`, 'discovery: home')
const foodTile = page.getByRole('link', { name: /Food & Dining, \d+ places/ })
check(await foodTile.getAttribute('href') === '/listings?group=food-and-dining', 'discovery: Food & Dining tile links to the whole group')
await foodTile.click()
await page.getByRole('heading', { name: 'Food & Dining in Dahanu', exact: true }).waitFor({ timeout: 15_000 })
for (const name of ['Seaside Thali House', 'Morning Brew Cafe', 'Green Acre Organic Farm']) {
  check(await page.getByRole('heading', { name, exact: true }).isVisible(), `discovery: grouped directory includes ${name}`)
}
check(await page.getByRole('heading', { name: 'Harbour View Stay', exact: true }).count() === 0, 'discovery: excludes business outside selected group')
await page.getByRole('link', { name: /^Cafe/ }).first().click()
await page.waitForURL(/member=cafe/)
await page.getByRole('heading', { name: 'Seaside Thali House' }).waitFor({ state: 'hidden', timeout: 15_000 })
await page.getByRole('link', { name: 'All Food & Dining', exact: true }).click()
await page.getByRole('heading', { name: 'Seaside Thali House' }).waitFor({ timeout: 15_000 })
check(new URL(page.url()).searchParams.get('member') === null, 'discovery: group member filters can return to all group listings')
await page.getByRole('combobox', { name: 'Sort businesses' }).selectOption('a-z')
await page.waitForURL(/sort=a-z/)
const groupSearch = page.getByRole('textbox', { name: 'Search businesses, services or areas' })
await groupSearch.fill('Morning Brew')
await page.getByRole('heading', { name: 'Morning Brew Cafe' }).waitFor({ timeout: 15_000 })
await page.getByRole('heading', { name: 'Seaside Thali House' }).waitFor({ state: 'hidden', timeout: 15_000 })
check(new URL(page.url()).searchParams.get('group') === 'food-and-dining', 'discovery: search and sort preserve the selected group')

await visit(`${BASE}/explore`, 'discovery: Explore hub')
check(await page.getByRole('heading', { name: 'Explore Dahanu' }).isVisible(), 'discovery: unified Explore heading')
for (const href of ['/listings', '/shop', '/guides', '/polls', '/play']) {
  check(await page.locator(`main a[href="${href}"]`).count() > 0, `discovery: Explore links to ${href}`)
}
check((await page.locator('main a[href*="find.localhost"]').count()) > 0, 'discovery: Explore links to standalone Find')
check((await page.locator('main a[href*="buytogether.localhost"]').count()) === (BUY_TOGETHER ? 1 : 0), 'discovery: Explore respects Buy Together launch flag')

await visit(`${BASE}/search?q=chikoo&kind=guide`, 'discovery: guide search')
check(await page.getByRole('heading', { name: /Chikoo Season in Dahanu/ }).isVisible(), 'discovery: published guides appear in search')
check(await page.locator('nav[aria-label="Result types"] a[aria-current="page"]').innerText().then(text => text.startsWith('Guides')), 'discovery: result type is selected')
await visit(`${BASE}/search?q=Electrican&kind=professional`, 'discovery: typo-tolerant professional search')
check(await page.getByRole('heading', { name: 'Ravi Electricals', exact: true }).isVisible(), 'discovery: existing typo-tolerant professional search works')
await page.getByRole('link', { name: 'Bordi', exact: true }).click()
await page.getByRole('heading', { name: 'No results found', exact: true }).waitFor({ timeout: 15_000 })
check(await page.getByRole('link', { name: 'Clear filters', exact: true }).isVisible(), 'discovery: area filter has clear recovery action')

// A business subdomain serves that business's page (src/proxy.ts).
// Chromium resolves *.localhost to the loopback address by itself.
const subdomainBase = BASE.replace('://localhost', '://seaside-thali.localhost')
await visit(`${subdomainBase}/`, 'business subdomain')
check(await page.locator('text=Seaside Thali House').first().isVisible(), 'business subdomain shows that business')

// ── Buy Together (on for disposable local E2E only) ────────────────────
if (BUY_TOGETHER) {
  await visit(`${BASE}/`, 'homepage Buy Together promo')
  const homepageBuyTogether = page.getByTestId('home-buy-together-feature')
  check(await homepageBuyTogether.isVisible(), 'homepage prominently advertises Buy Together')
  check(
    await homepageBuyTogether.getAttribute('href') === `${BASE.replace('://localhost', '://buytogether.localhost')}/`,
    'homepage Buy Together promo links to the standalone product',
  )
  await visit(`${BASE}/buy-together`, 'Buy Together public board')
  check(await page.locator('text=More buyers.').first().isVisible(), 'Buy Together public headline')
  const buyHost = BASE.replace('://localhost', '://buytogether.localhost')
  await visit(`${buyHost}/`, 'Buy Together standalone subdomain')
  check(await page.locator('text=More buyers.').first().isVisible(), 'Buy Together standalone routing')
  const ogImage = await page.locator('meta[property="og:image"]').first().getAttribute('content')
  const twitterImage = await page.locator('meta[name="twitter:image"]').first().getAttribute('content')
  check(Boolean(ogImage?.endsWith('/api/buy-together/social-image/v1')), 'Buy Together has a dedicated Open Graph image')
  check(twitterImage === ogImage, 'Buy Together uses the same branded Twitter image')
  const card = await page.request.get(`${BASE}/api/buy-together/social-image/v1`)
  check(card.ok() && card.headers()['content-type']?.includes('image/png'), 'Buy Together social image is publicly served as PNG')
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

  // Only exercise the global notification switch on our disposable local
  // stack. Never call a real cron endpoint or send anything from this test.
  if (['localhost', '127.0.0.1'].includes(new URL(BASE).hostname)) {
    const monthlySwitch = page.getByRole('switch', { name: 'Monthly business summaries' })
    await monthlySwitch.waitFor({ state: 'visible', timeout: 15_000 })
    check(await monthlySwitch.getAttribute('aria-checked') === 'false', 'monthly summaries default to off')
    try {
      await monthlySwitch.click()
      await page.getByRole('switch', { name: 'Monthly business summaries', checked: true })
        .waitFor({ state: 'visible', timeout: 15_000 })
      await visit(`${BASE}/admin`, 'monthly summary setting reloaded (on)')
      check(await monthlySwitch.getAttribute('aria-checked') === 'true', 'monthly summary enable persists')
    } finally {
      // Restore the safe setting even if the preceding check fails.
      await visit(`${BASE}/admin`, 'monthly summary reset')
      await monthlySwitch.waitFor({ state: 'visible', timeout: 15_000 })
      if (await monthlySwitch.getAttribute('aria-checked') === 'true') await monthlySwitch.click()
      await page.getByRole('switch', { name: 'Monthly business summaries', checked: false })
        .waitFor({ state: 'visible', timeout: 15_000 })
      await visit(`${BASE}/admin`, 'monthly summary setting reloaded (off)')
      check(await monthlySwitch.getAttribute('aria-checked') === 'false', 'monthly summary disable persists')
    }
  }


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
    // The URL can change before the destination finishes streaming.
    // Wait for actual page content, not only the URL.
    await page.waitForURL(new RegExp('/buy-together/g/[0-9a-f-]{36}$'), { timeout: 15_000 })
    await page.getByText('Awaiting admin review').first().waitFor({ state: 'visible', timeout: 15_000 })
    check(await page.getByText('Awaiting admin review').first().isVisible(), 'new buying group pending moderation')
    const pendingGroupId = new URL(page.url()).pathname.split('/').pop()
    check((await page.request.get(`${BASE}/api/buy-together/social-image/v1/${pendingGroupId}`)).status() === 404, 'pending group progress image is not public')
    check(await page.getByRole('button', { name: 'Share invitation' }).count() === 0, 'pending group cannot be shared')
    check(await page.getByText('Target reached email: Off', { exact: true }).isVisible(), 'new member has not opted into milestone email')
    await page.getByRole('button', { name: 'Email me when target is reached' }).click()
    await page.getByText('Target email enabled.', { exact: true }).waitFor({ timeout: 15000 })
    await page.getByRole('button', { name: 'Turn target email off' }).click()
    await page.getByText('Target email disabled.', { exact: true }).waitFor({ timeout: 15000 })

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
      const detailHeading = page.getByRole('heading', { name: 'E2E Honda City bulk purchase', level: 1, exact: true })
      await detailHeading.waitFor({ state: 'visible', timeout: 15_000 })
      check(await detailHeading.isVisible(), 'click opens group detail')
      // The previous group board can still be present during streamed navigation.
      // Scope progress assertions to the detail section, not the old card.
      const detail = detailHeading.locator('..')
      const progress = detail.getByRole('progressbar', { name: 'Buyer target progress' })
      await progress.waitFor({ state: 'visible', timeout: 15_000 })
      check(await progress.getAttribute('aria-valuetext') === '1 interested buyers of 10 target', 'group progress count visible on detail')
      await detail.getByRole('button', { name: 'Share invitation' }).waitFor({ state: 'visible', timeout: 15_000 })
      check(await detail.getByText('9 more buyers to reach the target', { exact: true }).isVisible(), 'group shows remaining buyer target')
      check(pageErrors.length === 0, 'group card navigation has no page or hydration errors')
      // Verify a direct request as well, as social crawlers do not follow client navigation.
      await visit(`${BASE}${groupHref}`, 'public buying group detail')
      const groupId = groupHref.split('/').pop()
      check((await page.locator('meta[property="og:title"]').first().getAttribute('content'))?.includes('E2E Honda City bulk purchase'), 'group has its own share title')
      check((await page.locator('meta[property="og:image"]').first().getAttribute('content'))?.endsWith(`/api/buy-together/social-image/v1/${groupId}`), 'group has a group-specific share image')
      const progressImage = await page.request.get(`${BASE}/api/buy-together/social-image/v1/${groupId}`)
      check(progressImage.ok() && progressImage.headers()['content-type']?.includes('image/png'), 'public group progress card is PNG')
      check((await page.getByRole('link', { name: 'WhatsApp', exact: true }).getAttribute('href'))?.startsWith('https://wa.me/?text='), 'invitation opens user-selected WhatsApp recipients; no automatic sends')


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
