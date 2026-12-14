import 'server-only'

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
  const members = await db.from('buy_together_members').select('group_id').in('group_id', ids)
  if (members.error) {
    console.error('[buy-together] count unavailable:', members.error.code)
    return []
  }
  const counts = new Map<string, number>()
  for (const row of members.data ?? []) counts.set(row.group_id, (counts.get(row.group_id) ?? 0) + 1)
  return groups.map((group) => ({ ...group, memberCount: counts.get(group.id) ?? 0 }))
}

export async function getBuyTogetherGroup(id: string): Promise<(BuyGroup & { memberCount: number }) | null> {
  const db = createAdminClient()
  if (!db) return null
  const { data, error } = await db.from('buy_together_groups').select(GROUP_COLUMNS).eq('id', id).maybeSingle()
  if (error || !data) return null
  const { count, error: countError } = await db.from('buy_together_members')
    .select('user_id', { count: 'exact', head: true }).eq('group_id', id)
  if (countError) return null
  return { ...(data as BuyGroup), memberCount: count ?? 0 }
}

export async function isBuyTogetherMember(groupId: string, userId: string): Promise<boolean> {
  const db = createAdminClient()
  if (!db) return false
  const { data } = await db.from('buy_together_members').select('user_id')
    .eq('group_id', groupId).eq('user_id', userId).maybeSingle()
  return Boolean(data)
}
