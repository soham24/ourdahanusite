'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { getUserRole } from '@/app/actions/admin'
import { revalidateSettingsCache } from '@/lib/cache-tags'
import { MONTHLY_SUMMARY_SETTING_KEY } from '@/lib/monthly-summary-settings'
import { revalidatePath } from 'next/cache'

export async function setFeaturedListing(subdomain: string): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()
  const { role } = await getUserRole(supabase)
  if (role !== 'admin') return { error: 'Admin access required' }

  const admin = createAdminClient()
  if (!admin) return { error: 'Server configuration error' }

  const clean = subdomain.trim().toLowerCase()
  if (!clean) return { error: 'Subdomain is required' }

  const { error } = await admin
    .from('site_settings')
    .upsert({ key: 'featured_listing_subdomain', value: clean, updated_at: new Date().toISOString() })

  if (error) return { error: error.message }

  revalidateSettingsCache()
  return { success: true }
}

/** Globally enable or disable the owners' scheduled monthly summaries. */
export async function setMonthlySummaryEnabled(enabled: boolean): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()
  const { user, role } = await getUserRole(supabase)
  if (!user || role !== 'admin') return { error: 'Admin access required' }
  if (typeof enabled !== 'boolean') return { error: 'Invalid monthly summary setting' }

  const admin = createAdminClient()
  if (!admin) return { error: 'Server configuration error' }

  const { error } = await admin
    .from('site_settings')
    .upsert({
      key: MONTHLY_SUMMARY_SETTING_KEY,
      value: enabled ? 'true' : 'false',
      updated_at: new Date().toISOString(),
    })

  if (error) {
    console.error('[monthly-summary] setting save failed', error.message)
    return { error: 'Could not save the monthly summary setting. Please try again.' }
  }

  revalidatePath('/admin')
  return { success: true }
}
