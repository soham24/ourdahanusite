import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin-client'
import type { GroupOffer, PrivateGroupOffer, BuyerDecision } from '@/lib/buy-together-offers'

const PUBLIC_COLUMNS = 'id,group_id,dealer_name,dealer_location,variant,price_inr,reference_price_inr,inclusions,expires_at,created_at'

export async function getPublicOffersForGroup(groupId: string): Promise<GroupOffer[]> {
  const db = createAdminClient()
  if (!db) return []
  const { data, error } = await db.from('buy_together_offers')
    .select(PUBLIC_COLUMNS).eq('group_id', groupId).eq('status', 'approved')
    .gt('expires_at', new Date().toISOString()).order('price_inr', { ascending: true }).limit(50)
  if (error) {
    console.error('[buy-together] cannot load approved offers:', error.code)
    return []
  }
  return (data ?? []).map(row => ({
    ...row,
    price_inr: Number(row.price_inr),
    reference_price_inr: row.reference_price_inr === null ? null : Number(row.reference_price_inr),
  })) as GroupOffer[]
}

export async function getMyOfferForGroup(groupId: string, userId: string): Promise<{ status: string; id: string } | null> {
  const db = createAdminClient()
  if (!db) return null
  const { data } = await db.from('buy_together_offers')
    .select('id,status').eq('group_id', groupId).eq('submitted_by', userId).maybeSingle()
  return data
}

export async function getMyBuyerDecision(groupId: string, userId: string):
  Promise<{ offer_id: string; response: BuyerDecision } | null> {
  const db = createAdminClient()
  if (!db) return null
  const { data } = await db.from('buy_together_offer_responses')
    .select('offer_id,response').eq('group_id', groupId).eq('user_id', userId).maybeSingle()
  return data as { offer_id: string; response: BuyerDecision } | null
}

export type AdminGroupOffer = PrivateGroupOffer & { confirmations: number; declines: number }

export async function getAdminOffers(groupIds: string[]): Promise<AdminGroupOffer[]> {
  const db = createAdminClient()
  if (!db || groupIds.length === 0) return []
  const { data: offers, error } = await db.from('buy_together_offers')
    .select('id,group_id,submitted_by,dealer_name,dealer_location,dealer_phone,dealer_email,variant,price_inr,reference_price_inr,inclusions,expires_at,status,created_at')
    .in('group_id', groupIds).order('created_at', { ascending: false }).limit(200)
  if (error) {
    console.error('[buy-together] admin offers error:', error.code)
    return []
  }
  const { data: responses, error: responseError } = await db.from('buy_together_offer_responses')
    .select('offer_id,response').in('group_id', groupIds).limit(1000)
  if (responseError) {
    console.error('[buy-together] admin decision summary unavailable:', responseError.code)
    return []
  }
  const counts = new Map<string, { confirmations: number; declines: number }>()
  for (const r of responses ?? []) {
    const row = counts.get(r.offer_id) ?? { confirmations: 0, declines: 0 }
    if (r.response === 'confirmed') row.confirmations++
    if (r.response === 'declined') row.declines++
    counts.set(r.offer_id, row)
  }
  return (offers ?? []).map(o => ({
    ...o,
    price_inr: Number(o.price_inr),
    reference_price_inr: o.reference_price_inr === null ? null : Number(o.reference_price_inr),
    ...(counts.get(o.id) ?? { confirmations: 0, declines: 0 }),
  })) as AdminGroupOffer[]
}
