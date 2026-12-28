'use server'

import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { requireAdmin } from '@/app/actions/admin'
import { cleaned, validGroupId, type FormState } from '@/lib/buy-together'
import { buildStandaloneUrl } from '@/lib/standalone-hosts'
import { siteConfig } from '@/lib/site'
import { eligibleMilestoneRecipients } from '@/lib/buy-together-sharing'

type AdminBuyResult = FormState

async function adminDatabase() {
  const client = await createClient()
  await requireAdmin(client)
  return createAdminClient()
}

export async function changeBuyingGroupStatus(_prior: AdminBuyResult, form: FormData): Promise<AdminBuyResult> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is not enabled.' }
  const db = await adminDatabase()
  if (!db) return { error: 'Database unavailable.' }
  const groupId = cleaned(form.get('groupId'), 50)
  const status = cleaned(form.get('status'), 30)
  if (!validGroupId(groupId) || !['open', 'negotiating', 'closed'].includes(status)) return { error: 'Invalid request.' }
  const { error } = await db.from('buy_together_groups')
    .update({ status, updated_at: new Date().toISOString() }).eq('id', groupId)
  if (error) return { error: 'Could not update status.' }
  revalidatePath('/admin/buy-together')
  revalidatePath('/buy-together')
  revalidatePath('/buy-together/g/' + groupId)
  return { error: '', success: 'Status updated.' }
}

/**
 * An administrator explicitly starts a small batch. A per-member database
 * claim prevents concurrent clicks from sending duplicates; Resend's
 * idempotency key protects provider retries for 24 hours.
 *
 * This is email-submission tracking, NOT proof of inbox delivery.
 */
export async function notifyBuyingGroup(_prior: AdminBuyResult, form: FormData): Promise<AdminBuyResult> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is not enabled.' }
  const db = await adminDatabase()
  if (!db) return { error: 'Database unavailable.' }
  if (!process.env.RESEND_API_KEY) return { error: 'Email provider is not configured.' }
  const groupId = cleaned(form.get('groupId'), 50)
  if (!validGroupId(groupId)) return { error: 'Invalid group.' }

  const { data: group, error: groupError } = await db.from('buy_together_groups')
    .select('id,title,target_count,status').eq('id', groupId).maybeSingle()
  if (groupError || !group || !['open', 'negotiating'].includes(group.status)) {
    return { error: 'This group cannot be notified.' }
  }

  const { data: members, error: membersError } = await db.from('buy_together_members')
    .select('user_id,name,email,notified_at,notification_claimed_at,milestone_email_opt_in').eq('group_id', groupId)
  if (membersError || !members) return { error: 'Could not verify milestone email preferences. No emails were sent.' }
  if (members.length < group.target_count) {
    return { error: 'The target number of buyers has not been reached.' }
  }

  const staleBefore = new Date(Date.now() - 15 * 60 * 1000).toISOString()
  const eligible = eligibleMilestoneRecipients(members, staleBefore)
  if (!eligible.length) {
    return { error: '', success: 'No opted-in, unsent buyers are available. An existing email batch may still be running.' }
  }

  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)
  const link = buildStandaloneUrl('buytogether', '/g/' + groupId)
  let sent = 0
  let failed = 0
  // Bound server-action duration so a group of 100 does not time out.
  for (const member of eligible.slice(0, 10)) {
    const claimAt = new Date().toISOString()
    const claim = await db.from('buy_together_members')
      .update({ notification_claimed_at: claimAt })
      .eq('group_id', groupId)
      .eq('user_id', member.user_id)
      .eq('milestone_email_opt_in', true)
      .is('notified_at', null)
      .or(`notification_claimed_at.is.null,notification_claimed_at.lt.${staleBefore}`)
      .select('user_id').maybeSingle()
    if (claim.error || !claim.data) {
      if (claim.error) console.error('[buy-together] claim failed', claim.error.code)
      continue
    }

    const releaseClaim = async () => {
      const released = await db.from('buy_together_members')
        .update({ notification_claimed_at: null })
        .eq('group_id', groupId)
        .eq('user_id', member.user_id)
        .eq('notification_claimed_at', claimAt)
      if (released.error) console.error('[buy-together] release failed', released.error.code)
    }

    try {
      const { data: stillEligible, error: eligibilityError } = await db.from('buy_together_members')
        .select('user_id').eq('group_id', groupId).eq('user_id', member.user_id)
        .eq('milestone_email_opt_in', true).eq('notification_claimed_at', claimAt).is('notified_at', null).maybeSingle()
      if (eligibilityError || !stillEligible) {
        await releaseClaim()
        continue
      }
      const { error: emailError } = await resend.emails.send({
        from: `${siteConfig.name} <hello@${siteConfig.domain}>`,
        to: member.email,
        subject: 'Your Buy Together group has reached its target!',
        text: `Hello ${member.name},\n\nYour Buy Together group "${group.title}" has reached ${group.target_count} interested buyers. OurDahanu will coordinate next steps with you. No price or discount has been guaranteed and joining does not oblige you to buy.\n\nView group: ${link}\n\nYour contact details are not shared with other buyers. Manage preferences or leave the group through the link above.\nOurDahanu`,
      }, {
        idempotencyKey: `buytogether-ready/${groupId}/${member.user_id}`,
      })
      if (emailError) {
        failed++
        console.error('[buy-together] provider rejected email', emailError.name)
        await releaseClaim()
        continue
      }
      const updated = await db.from('buy_together_members')
        .update({ notified_at: new Date().toISOString(), notification_claimed_at: null })
        .eq('group_id', groupId)
        .eq('user_id', member.user_id)
        .eq('notification_claimed_at', claimAt)
        .is('notified_at', null)
        .select('user_id').maybeSingle()
      if (updated.error || !updated.data) {
        failed++
        console.error('[buy-together] could not record email submission', updated.error?.code ?? 'not found')
        await releaseClaim()
        continue
      }
      sent++
    } catch (error) {
      failed++
      console.error('[buy-together] email attempt failed', error instanceof Error ? error.name : 'unknown')
      await releaseClaim()
    }
  }
  revalidatePath('/admin/buy-together')
  return { error: '', success: `Submitted ${sent} email(s) to the provider. ${failed} failed. Up to 10 opted-in buyers per click; reload and retry outstanding registrations. Inbox delivery is not guaranteed.` }
}
