'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { requireAdmin } from '@/app/actions/admin'
import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { cleaned, validGroupId, type FormState } from '@/lib/buy-together'
import { parseOffer, parseDecision } from '@/lib/buy-together-offers'
import { getStandaloneSubdomain } from '@/lib/standalone-hosts'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { createClient } from '@/lib/supabase/server'

async function signedIn() {
  const auth = await createClient()
  const { data: { user } } = await auth.auth.getUser()
  if (!user?.email || user.is_anonymous) return null
  return { id: user.id, email: user.email }
}

async function groupPath(groupId: string) {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  return getStandaloneSubdomain(host) === 'buytogether'
    ? '/g/' + groupId : '/buy-together/g/' + groupId
}

export async function submitDealerOffer(_state: FormState, form: FormData): Promise<FormState> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is unavailable.' }
  const user = await signedIn()
  if (!user) return { error: 'Sign in before offering a dealer quote.' }
  const groupId = cleaned(form.get('groupId'), 50)
  if (!validGroupId(groupId)) return { error: 'Invalid buying group.' }
  const parsed = parseOffer(form)
  if ('error' in parsed) return { error: parsed.error }
  const db = createAdminClient()
  if (!db) return { error: 'Service temporarily unavailable.' }

  const { data: group, error: groupError } = await db.from('buy_together_groups')
    .select('status').eq('id', groupId).maybeSingle()
  if (groupError || !group || !['open', 'negotiating'].includes(group.status)) {
    return { error: 'This buying group is not accepting quotations.' }
  }
  const { count, error: rateError } = await db.from('buy_together_offers')
    .select('id', { count: 'exact', head: true })
    .eq('submitted_by', user.id).gte('created_at', new Date(Date.now() - 86400000).toISOString())
  if (rateError) return { error: 'Could not verify posting limits. Try again.' }
  if ((count ?? 0) >= 3) return { error: 'You can send three quotations per day.' }

  const { error } = await db.from('buy_together_offers').insert({
    ...parsed.data, group_id: groupId, submitted_by: user.id, dealer_email: user.email, status: 'pending',
  })
  if (error?.code === '23505') return { error: 'You already submitted a quote for this group. Contact the admin to request a revision.' }
  if (error) {
    console.error('[buy-together] quote submission failed:', error.code)
    return { error: 'Could not submit your quote. Please try again.' }
  }
  revalidatePath('/admin/buy-together')
  revalidatePath('/buy-together/g/' + groupId)
  redirect(await groupPath(groupId))
}

export async function respondToDealerOffer(_state: FormState, form: FormData): Promise<FormState> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is unavailable.' }
  const user = await signedIn()
  if (!user) return { error: 'Sign in to respond to an offer.' }
  const groupId = cleaned(form.get('groupId'), 50)
  const offerId = cleaned(form.get('offerId'), 50)
  const decision = parseDecision(form.get('decision'))
  if (!validGroupId(groupId) || !validGroupId(offerId) || !decision) return { error: 'Invalid offer response.' }
  const db = createAdminClient()
  if (!db) return { error: 'Service temporarily unavailable.' }

  const { data: member } = await db.from('buy_together_members')
    .select('user_id').eq('group_id', groupId).eq('user_id', user.id).maybeSingle()
  if (!member) return { error: 'Only registered buyers can respond to an offer.' }
  const { data: group } = await db.from('buy_together_groups')
    .select('status').eq('id', groupId).maybeSingle()
  if (!group || !['open', 'negotiating'].includes(group.status)) return { error: 'The buying group is closed.' }
  const { data: offer } = await db.from('buy_together_offers')
    .select('id,status,expires_at').eq('id', offerId).eq('group_id', groupId).maybeSingle()
  if (!offer || offer.status !== 'approved' || new Date(offer.expires_at).getTime() <= Date.now()) {
    return { error: 'This quote is no longer available.' }
  }

  const { error } = await db.from('buy_together_offer_responses')
    .upsert({ group_id: groupId, user_id: user.id, offer_id: offerId, response: decision, updated_at: new Date().toISOString() },
      { onConflict: 'group_id,user_id' })
  if (error) {
    console.error('[buy-together] buyer response failed:', error.code)
    return { error: 'Could not save your response. Please try again.' }
  }
  revalidatePath('/admin/buy-together')
  revalidatePath('/buy-together/g/' + groupId)
  redirect(await groupPath(groupId))
}

export async function moderateDealerOffer(_state: FormState, form: FormData): Promise<FormState> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is unavailable.' }
  const auth = await createClient()
  const admin = await requireAdmin(auth)
  const offerId = cleaned(form.get('offerId'), 50)
  const action = cleaned(form.get('decision'), 32)
  if (!validGroupId(offerId) || !['approved', 'rejected', 'withdrawn'].includes(action)) {
    return { error: 'Invalid moderation action.' }
  }
  const db = createAdminClient()
  if (!db) return { error: 'Database unavailable.' }
  const { data: offer, error: loadError } = await db.from('buy_together_offers')
    .select('id,group_id,status,expires_at').eq('id', offerId).maybeSingle()
  if (loadError || !offer) return { error: 'Offer was not found.' }
  if ((action === 'approved' || action === 'rejected') && offer.status !== 'pending') {
    return { error: 'Only pending offers can be approved or rejected.' }
  }
  if (action === 'withdrawn' && offer.status !== 'approved') {
    return { error: 'Only an approved offer can be withdrawn.' }
  }
  if (action === 'approved' && new Date(offer.expires_at).getTime() <= Date.now()) {
    return { error: 'Expired offers cannot be approved.' }
  }
  const { data: updated, error } = await db.from('buy_together_offers')
    .update({ status: action, reviewed_at: new Date().toISOString(), reviewed_by: admin.id })
    .eq('id', offerId).eq('status', offer.status).select('id').maybeSingle()
  if (error || !updated) return { error: 'Another admin changed this offer. Reload and try again.' }
  revalidatePath('/admin/buy-together')
  revalidatePath('/buy-together/g/' + offer.group_id)
  revalidatePath('/buy-together')
  return { error: '', success: action === 'approved' ? 'Offer approved and visible to buyers.' : 'Offer status updated.' }
}
