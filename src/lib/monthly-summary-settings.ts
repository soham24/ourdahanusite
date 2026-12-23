import type { SupabaseClient } from '@supabase/supabase-js'

export const MONTHLY_SUMMARY_SETTING_KEY = 'monthly_summary_enabled'

export type MonthlySummarySetting = 'enabled' | 'disabled' | 'unavailable'

/** Read directly from the database; the job must never use a cached flag. */
export async function getMonthlySummarySetting(db: SupabaseClient | null): Promise<MonthlySummarySetting> {
  if (!db) return 'unavailable'

  try {
    const { data, error } = await db
      .from('site_settings')
      .select('value')
      .eq('key', MONTHLY_SUMMARY_SETTING_KEY)
      .maybeSingle()

    if (error) {
      console.error('[monthly-summary] setting read failed', error.message)
      return 'unavailable'
    }

    // Opt in only. Missing, null, false, or any unexpected value is OFF.
    return data?.value === 'true' ? 'enabled' : 'disabled'
  } catch {
    console.error('[monthly-summary] setting read failed')
    return 'unavailable'
  }
}
