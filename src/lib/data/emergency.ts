import 'server-only'

import { cacheLife, cacheTag } from 'next/cache'

import { CACHE_TAGS } from '@/lib/cache-tags'
import { URGENT_PUBLIC_CACHE } from '@/lib/cache-policy'
import { logCacheRegeneration } from '@/lib/isr-debug'
import { createPublicClient } from '@/lib/supabase/public'
import { readOrThrow } from '@/lib/data/read'
import { currentEmergencyAlerts, type EmergencyAlert } from '@/lib/emergency-alerts'

export async function getActiveEmergencyAlerts(): Promise<EmergencyAlert[]> {
  'use cache: remote'

  cacheLife(URGENT_PUBLIC_CACHE)
  cacheTag(CACHE_TAGS.emergency)
  logCacheRegeneration({ scope: 'public:emergency-notices', tags: [CACHE_TAGS.emergency] })

  const supabase = createPublicClient()
  const data = readOrThrow(await supabase
    .from('emergency_alerts')
    .select('id, title, description, severity, active, expires_at, created_at')
    .eq('active', true), 'emergency alerts')

  return currentEmergencyAlerts(data ?? [], Date.now())
}

/** Call from request-time rendering to drop expired notices even in a cached result. */
export async function getCurrentEmergencyNotices(): Promise<EmergencyAlert[]> {
  return currentEmergencyAlerts(await getActiveEmergencyAlerts(), Date.now())
}

export async function getActiveEmergencyAlert(): Promise<EmergencyAlert | null> {
  return (await getActiveEmergencyAlerts())[0] ?? null
}
