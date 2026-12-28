import 'server-only'

import { cache } from 'react'

import { createAdminClient } from '@/lib/supabase/admin-client'
import type { BuyGroup, PublicBuyGroup } from '@/lib/buy-together'

const PUBLIC_GROUP_COLUMNS = 'id, title, category, brand, model, details, area, target_count, status, created_at'
const GROUP_COLUMNS = 'id, title, category, brand, model, details, area, target_count, status, created_at, created_by'

export async function getBuyTogetherGroups(): Promise<PublicBuyGroup[]> {
  const db = createAdminClient()
  if (!db) return []
  const { data, error } = await db.from('buy_together_groups')
    .select(PUBLIC_GROUP_COLUMNS).in('status', ['open', 'negotiating']).order('created_at', { ascending: false }).limit(100)
  if (error) {
    console.error('[buy-together] public board unavailable:', error.code)
    return []
  }
  const groups = (data ?? []) as Omit<BuyGroup, 'created_by'>[]
  if (groups.length === 0) return []
  const ids = groups.map((group) => group.id)
  const countsResult = await db.rpc('buy_together_member_counts', { group_ids: ids })
  if (countsResult.error) {
    console.error('[buy-together] count unavailable:', countsResult.error.code)
    return []
  }
  const counts = new Map<string, number>()
  for (const row of countsResult.data ?? []) counts.set(row.group_id, Number(row.member_count))
  return groups.map((group) => ({ ...group, memberCount: counts.get(group.id) ?? 0 }))
}

// Request-local memoization allows metadata and page rendering to share
// the same aggregate lookup without caching any group globally.
export const getBuyTogetherGroup = cache(async function (id: string): Promise<(BuyGroup & { memberCount: number }) | null> {
  const db = createAdminClient()
  if (!db) return null
  // These queries are independent. Avoid two sequential network roundtrips
  // when opening a group; no member identity leaves the server.
  const [group, members] = await Promise.all([
    db.from('buy_together_groups').select(GROUP_COLUMNS).eq('id', id).maybeSingle(),
    db.from('buy_together_members').select('user_id', { count: 'exact', head: true }).eq('group_id', id),
  ])
  const { data, error } = group
  const { count, error: countError } = members
  if (error || !data || countError) {
    if (error || countError) console.error('[buy-together] group load failed:', (error || countError)?.code)
    return null
  }
  return { ...(data as BuyGroup), memberCount: count ?? 0 }
})

export async function isBuyTogetherMember(groupId: string, userId: string): Promise<boolean> {
  const db = createAdminClient()
  if (!db) return false
  const { data } = await db.from('buy_together_members').select('user_id')
    .eq('group_id', groupId).eq('user_id', userId).maybeSingle()
  return Boolean(data)
}

// Separate optional preference so a deployment prior to the additive
// migration can still display, join and leave groups as before.
export async function getBuyTogetherMilestonePreference(groupId: string, userId: string) {
  const db = createAdminClient()
  if (!db) return null
  const { data, error } = await db.from('buy_together_members')
    .select('milestone_email_opt_in,notified_at').eq('group_id', groupId).eq('user_id', userId).maybeSingle()
  if (error || !data) return null
  return { enabled: data.milestone_email_opt_in === true, alreadySent: Boolean(data.notified_at) }
}
