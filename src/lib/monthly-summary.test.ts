import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import { createClient } from '@supabase/supabase-js'

import { monthTotals, summaryMonth } from './monthly-summary'
import { getMonthlySummarySetting, MONTHLY_SUMMARY_SETTING_KEY } from './monthly-summary-settings'
import type { ListingEventRow } from './listing-stats'
import { listingCompleteness } from './listing-completeness'
import * as sharedSecret from './http/shared-secret'

test('on the 1st it reports the month that just ended, against the one before', () => {
  assert.deepEqual(summaryMonth('2026-11-01'), {
    key: '2026-10',
    label: 'October 2026',
    start: '2026-10-01',
    end: '2026-10-31',
    priorStart: '2026-09-01',
    priorEnd: '2026-09-30',
  })
})

test('January reports December of the year before', () => {
  const month = summaryMonth('2027-01-01')
  assert.equal(month.key, '2026-12')
  assert.equal(month.label, 'December 2026')
  assert.equal(month.priorStart, '2026-11-01')
})

test('March compares with a 28 or 29 day February', () => {
  assert.equal(summaryMonth('2027-03-01').end, '2027-02-28')
  assert.equal(summaryMonth('2028-03-01').end, '2028-02-29')
})

test('a late run still reports the same month, so the claim stops a repeat', () => {
  assert.equal(summaryMonth('2026-11-01').key, summaryMonth('2026-11-17').key)
})

test('counts the reported month, takes only views from the month before, ignores the rest', () => {
  const month = summaryMonth('2026-11-01')
  const rows: ListingEventRow[] = [
    { listing_id: 'a', kind: 'view', day: '2026-10-01' },
    { listing_id: 'a', kind: 'view', day: '2026-10-31' },
    { listing_id: 'a', kind: 'phone', day: '2026-10-15' },
    { listing_id: 'a', kind: 'whatsapp', day: '2026-10-15' },
    { listing_id: 'a', kind: 'view', day: '2026-09-30' },
    { listing_id: 'a', kind: 'phone', day: '2026-09-30' },
    { listing_id: 'a', kind: 'view', day: '2026-11-01' },
    { listing_id: 'b', kind: 'view', day: '2026-08-31' },
  ]
  assert.deepEqual({ ...monthTotals(rows, month) }, {
    a: { views: 2, phone: 1, whatsapp: 1, priorViews: 1 },
  })
})

function settingsClient(body: unknown, status = 200) {
  return createClient('https://example.supabase.co', 'test-key', {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      fetch: async (input) => {
        const url = new URL(String(input))
        assert.equal(url.pathname, '/rest/v1/site_settings')
        assert.equal(url.searchParams.get('key'), `eq.${MONTHLY_SUMMARY_SETTING_KEY}`)
        assert.equal(url.searchParams.get('select'), 'value')
        return Response.json(body, { status })
      },
    },
  })
}

test('monthly summaries are disabled by default and require an explicit true value', async () => {
  for (const rows of [[], [{ value: null }], [{ value: 'false' }], [{ value: 'TRUE' }], [{ value: 'yes' }]]) {
    assert.equal(await getMonthlySummarySetting(settingsClient(rows)), 'disabled')
  }
  assert.equal(await getMonthlySummarySetting(settingsClient([{ value: 'true' }])), 'enabled')
})

test('monthly summary setting fails closed if the database is unavailable', async () => {
  assert.equal(await getMonthlySummarySetting(null), 'unavailable')
  assert.equal(
    await getMonthlySummarySetting(settingsClient({ message: 'database unavailable' }, 400)),
    'unavailable',
  )
})

// Exercise the real server action and cron route in an isolated module with
// disposable dependencies, without Next's request context or a live database.
// This is the same technique used by the payment security regression tests.
function loadModule<T>(path: string, deps: Record<string, unknown>): T {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8')
  const js = transformSync(source, { loader: 'ts', format: 'cjs', target: 'es2022' }).code
  const cjs = { exports: {} }
  new Function('require', 'exports', 'module', 'process', js)(
    (name: string) => {
      assert.ok(name in deps, `Unexpected dependency ${name}`)
      return deps[name]
    },
    cjs.exports,
    cjs,
    { env: { CRON_SECRET: 'local-test-cron-secret' } },
  )
  return cjs.exports as T
}

type DbResult = { data: unknown; error: { message: string } | null }
type SettingValue = string | null
function query(result: DbResult) {
  const q: Record<string, unknown> = {
    then: (resolve: (result: DbResult) => unknown, reject: (error: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  }
  for (const method of ['select', 'eq', 'not', 'in', 'gte', 'lte', 'order', 'range', 'or']) {
    q[method] = () => q
  }
  return q
}

function cronHarness(settings: (SettingValue | Error)[], lastSummaryMonth: string | null = null) {
  const settingsToRead = [...settings]
  const reads: string[] = []
  const claims: unknown[] = []
  const sent: unknown[][] = []
  const db = {
    from: (table: string) => {
      reads.push(table)
      if (table === 'site_settings') {
        const setting = settingsToRead.shift()
        assert.notEqual(setting, undefined, 'cron must not make unexpected settings reads')
        return {
          select: (columns: string) => {
            assert.equal(columns, 'value')
            return {
              eq: (column: string, key: string) => {
                assert.equal(column, 'key')
                assert.equal(key, MONTHLY_SUMMARY_SETTING_KEY)
                return {
                  maybeSingle: async () => setting instanceof Error
                    ? { data: null, error: { message: setting.message } }
                    : { data: setting === null ? null : { value: setting }, error: null },
                }
              },
            }
          },
        }
      }
      if (table === 'listings') {
        const q = query({
          data: [{
            id: 'listing-1', name: 'Sample business', owner_id: 'owner-1',
            subdomain: null, last_summary_month: lastSummaryMonth,
          }],
          error: null,
        })
        q.update = (record: unknown) => {
          claims.push(record)
          return query({ data: [{ id: 'listing-1' }], error: null })
        }
        return q
      }
      return query({
        data: table === 'listing_events' ? [{ listing_id: 'listing-1', kind: 'view', day: '2026-12-15' }] : [],
        error: null,
      })
    },
  }
  const { GET } = loadModule<{ GET: (request: Request) => Promise<Response> }>('../app/api/cron/monthly-summary/route.ts', {
    'next/server': { connection: async () => {}, NextResponse: { json: Response.json.bind(Response) } },
    '@/lib/india-time': { getIndiaToday: () => '2027-01-01' },
    '@/lib/listing-completeness': { listingCompleteness },
    '@/lib/monthly-summary': { monthTotals, summaryMonth },
    '@/lib/monthly-summary-settings': { getMonthlySummarySetting },
    '@/lib/notifications': {
      sendNotification: async (...args: unknown[]) => { sent.push(args); return true },
    },
    '@/lib/supabase/admin-client': { createAdminClient: () => db },
    '@/lib/http/shared-secret': sharedSecret,
  })
  return {
    reads, claims, sent,
    run: (dry = false, authorized = true) => GET(new Request(
      `https://example.test/api/cron/monthly-summary${dry ? '?dry=1' : ''}`,
      { headers: authorized ? { Authorization: 'Bearer local-test-cron-secret' } : {} },
    )),
  }
}

test('cron requires its secret; disabled and missing settings skip all delivery and listing reads', async () => {
  const unauthorized = cronHarness([])
  assert.equal((await unauthorized.run(false, false)).status, 401)
  assert.deepEqual(unauthorized.reads, [])
  for (const value of [null, 'false', 'yes']) {
    const cron = cronHarness([value])
    const response = await cron.run()
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ok: true, month: '2026-12', due: 0, sent: 0, reason: 'disabled' })
    assert.deepEqual(cron.reads, ['site_settings'])
    assert.deepEqual(cron.claims, [])
    assert.deepEqual(cron.sent, [])
  }
})

test('cron fails closed for initial read errors or an admin disabling it before a listing claim', async () => {
  for (const values of [[new Error('offline')], ['true', new Error('offline')], ['true', 'false']]) {
    const cron = cronHarness(values)
    const response = await cron.run()
    assert.equal(response.status, values.includes('false') ? 200 : 500)
    assert.deepEqual(cron.claims, [])
    assert.deepEqual(cron.sent, [])
  }
})

test('only enabled cron claims and delivers; repeated run and dry preview do not send', async () => {
  const cron = cronHarness(['true', 'true'])
  const response = await cron.run()
  assert.equal(response.status, 200)
  const result = await response.json()
  assert.equal(result.month, '2026-12')
  assert.equal(result.sent, 1)
  assert.deepEqual(cron.claims, [{ last_summary_month: '2026-12' }])
  assert.equal(cron.sent.length, 1)
  assert.equal(cron.sent[0][0], 'owner-1')
  assert.equal(cron.sent[0][1], 'listing.monthly_summary')

  const repeated = cronHarness(['true'], '2026-12')
  assert.equal((await (await repeated.run()).json()).due, 0)
  assert.deepEqual(repeated.claims, [])
  assert.deepEqual(repeated.sent, [])

  const dryRun = cronHarness([])
  const preview = await (await dryRun.run(true)).json()
  assert.equal(preview.dryRun, true)
  assert.equal(preview.due, 1)
  assert.equal(preview.preview.length, 1)
  assert.ok(!dryRun.reads.includes('site_settings'))
  assert.deepEqual(dryRun.claims, [])
  assert.deepEqual(dryRun.sent, [])
})

test('admin action persists the boolean as text and rejects unauthorized or malformed requests', async () => {
  let value: SettingValue = null
  let role = 'user'
  let user: { id: string } | null = { id: 'test-user' }
  let writes = 0
  let fail = false
  const revalidated: string[] = []
  const db = {
    from: (table: string) => {
      assert.equal(table, 'site_settings')
      return {
        upsert: async (record: { key: string; value: string; updated_at: string }) => {
          writes++
          assert.equal(record.key, MONTHLY_SUMMARY_SETTING_KEY)
          assert.ok(record.updated_at)
          if (fail) return { error: { message: 'write failed' } }
          value = record.value
          return { error: null }
        },
        select: () => ({ eq: () => ({
          maybeSingle: async () => ({ data: value === null ? null : { value }, error: null }),
        }) }),
      }
    },
  }
  const { setMonthlySummaryEnabled } = loadModule<{
    setMonthlySummaryEnabled: (enabled: unknown) => Promise<{ error?: string; success?: boolean }>
  }>('../app/actions/settings.ts', {
    '@/lib/supabase/server': { createClient: async () => ({}) },
    '@/lib/supabase/admin-client': { createAdminClient: () => db },
    '@/app/actions/admin': { getUserRole: async () => ({ user, role }) },
    '@/lib/cache-tags': { revalidateSettingsCache: () => {} },
    '@/lib/monthly-summary-settings': { MONTHLY_SUMMARY_SETTING_KEY },
    'next/cache': { revalidatePath: (path: string) => revalidated.push(path) },
  })
  // The real setting lookup observes the value saved by the action.
  const readSetting = () => getMonthlySummarySetting(db as unknown as Parameters<typeof getMonthlySummarySetting>[0])
  for (const unauthorizedRole of ['user', 'moderator', 'business_owner']) {
    role = unauthorizedRole
    assert.equal((await setMonthlySummaryEnabled(true)).error, 'Admin access required')
  }
  role = 'admin'
  user = null
  assert.equal((await setMonthlySummaryEnabled(true)).error, 'Admin access required')
  user = { id: 'test-admin' }
  assert.equal((await setMonthlySummaryEnabled('true')).error, 'Invalid monthly summary setting')
  assert.equal(writes, 0)
  assert.equal(await readSetting(), 'disabled')

  assert.deepEqual(await setMonthlySummaryEnabled(true), { success: true })
  assert.equal(await readSetting(), 'enabled')
  assert.deepEqual(await setMonthlySummaryEnabled(false), { success: true })
  assert.equal(await readSetting(), 'disabled')
  fail = true
  assert.ok((await setMonthlySummaryEnabled(true)).error)
  assert.equal(await readSetting(), 'disabled')
  assert.deepEqual(revalidated, ['/admin', '/admin'])
})
