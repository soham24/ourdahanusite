'use server'

import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'

import { cleaned, parseGroup, parseMember, validGroupId, type FormState } from '@/lib/buy-together'
import { getStandaloneSubdomain } from '@/lib/standalone-hosts'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { createClient } from '@/lib/supabase/server'

async function buyer() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !user.email || user.is_anonymous) return null
  return { id: user.id, email: user.email }
}

export async function createBuyingGroup(_previous: FormState, form: FormData): Promise<FormState> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is not open yet.' }
  const user = await buyer()
  if (!user) return { error: 'Log in with Google before creating a group.' }
  const group = parseGroup(form)
  if ('error' in group) return { error: group.error }
  const member = parseMember(form)
  if ('error' in member) return { error: member.error }
  const db = createAdminClient()
  if (!db) return { error: 'The service is temporarily unavailable.' }

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { count, error: rateError } = await db.from('buy_together_groups')
    .select('id', { count: 'exact', head: true }).eq('created_by', user.id).gte('created_at', oneDayAgo)
  if (rateError) return { error: 'Could not verify posting limits. Please try again.' }
  if ((count ?? 0) >= 3) return { error: 'You can suggest up to three groups per day.' }

  const { data, error } = await db.from('buy_together_groups')
    .insert({ ...group.data, created_by: user.id, target_count: 10, status: 'pending' })
    .select('id').single()
  if (error || !data) return { error: 'Could not create this group. Please try again.' }

  const joined = await db.from('buy_together_members').insert({
    group_id: data.id, user_id: user.id, email: user.email, ...member.data,
  })
  if (joined.error) {
    await db.from('buy_together_groups').delete().eq('id', data.id)
    return { error: 'Could not save your details. Please try again.' }
  }
  revalidatePath('/admin/buy-together')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  const returnPath = getStandaloneSubdomain(host) === 'buytogether'
    ? '/g/' + data.id
    : '/buy-together/g/' + data.id
  redirect(returnPath)
}

export async function joinBuyingGroup(_previous: FormState, form: FormData): Promise<FormState> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is not open yet.' }
  const user = await buyer()
  if (!user) return { error: 'Log in with Google before joining.' }
  const id = cleaned(form.get('groupId'), 50)
  if (!validGroupId(id)) return { error: 'Invalid group.' }
  const member = parseMember(form)
  if ('error' in member) return { error: member.error }
  const db = createAdminClient()
  if (!db) return { error: 'The service is temporarily unavailable.' }

  const group = await db.from('buy_together_groups').select('status').eq('id', id).maybeSingle()
  if (!group.data || group.data.status !== 'open') return { error: 'This group is not accepting new members.' }
  const { error } = await db.from('buy_together_members').insert({
    group_id: id, user_id: user.id, email: user.email, ...member.data,
  })
  if (error?.code === '23505') return { error: 'This account or mobile number has already joined this group.' }
  if (error) return { error: 'Could not join. Please try again.' }
  revalidatePath('/buy-together')
  revalidatePath('/buy-together/g/' + id)
  revalidatePath('/admin/buy-together')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  const returnPath = getStandaloneSubdomain(host) === 'buytogether'
    ? '/g/' + id
    : '/buy-together/g/' + id
  redirect(returnPath)
}

export async function leaveBuyingGroup(form: FormData): Promise<void> {
  if (!BUY_TOGETHER_ENABLED) return
  const user = await buyer()
  if (!user) return
  const id = cleaned(form.get('groupId'), 50)
  if (!validGroupId(id)) return
  const db = createAdminClient()
  if (!db) return
  await db.from('buy_together_members').delete().eq('group_id', id).eq('user_id', user.id)
  revalidatePath('/buy-together')
  revalidatePath('/buy-together/g/' + id)
  revalidatePath('/admin/buy-together')
}

// A member can explicitly opt in (or out) of the one target-reached email.
// No notification is sent by this action; the admin controls that separately.
export async function setBuyingGroupMilestoneEmail(_previous: FormState, form: FormData): Promise<FormState> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is not open yet.' }
  const user = await buyer()
  if (!user) return { error: 'Sign in before saving preferences.' }
  const groupId = cleaned(form.get('groupId'), 50)
  const preference = form.get('preference')
  if (!validGroupId(groupId) || (preference !== 'on' && preference !== 'off')) return { error: 'Invalid preference.' }
  const db = createAdminClient()
  if (!db) return { error: 'The service is temporarily unavailable.' }
  const { data, error } = await db.from('buy_together_members')
    .update({ milestone_email_opt_in: preference === 'on' })
    .eq('group_id', groupId).eq('user_id', user.id).select('user_id').maybeSingle()
  if (error || !data) return { error: 'Could not save the preference. Please try again.' }
  revalidatePath('/buy-together/g/' + groupId)
  revalidatePath('/admin/buy-together')
  return { error: '', success: preference === 'on' ? 'Target email enabled.' : 'Target email disabled.' }
}
