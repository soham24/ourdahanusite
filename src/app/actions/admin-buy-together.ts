'use server'

import { BUY_TOGETHER_ENABLED } from '@/lib/buy-together-flags'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { requireAdmin } from '@/app/actions/admin'
import { cleaned, validGroupId, type FormState } from '@/lib/buy-together'
import { buildStandaloneUrl } from '@/lib/standalone-hosts'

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

export async function notifyBuyingGroup(_prior: AdminBuyResult, form: FormData): Promise<AdminBuyResult> {
  if (!BUY_TOGETHER_ENABLED) return { error: 'Buy Together is not enabled.' }
  const db = await adminDatabase()
  if (!db) return { error: 'Database unavailable.' }
  if (!process.env.RESEND_API_KEY) return { error: 'Email provider is not configured.' }
  const groupId = cleaned(form.get('groupId'), 50)
  if (!validGroupId(groupId)) return { error: 'Invalid group.' }
  const { data: group } = await db.from('buy_together_groups')
    .select('id,title,target_count,status').eq('id', groupId).maybeSingle()
  if (!group || !['open', 'negotiating'].includes(group.status)) return { error: 'This group cannot be notified.' }
  const { data: members, error: membersError } = await db.from('buy_together_members')
    .select('user_id,name,email,notified_at').eq('group_id', groupId)
  if (membersError || !members) return { error: 'Could not read group members.' }
  if (members.length < group.target_count) return { error: 'The target number of buyers has not been reached.' }
  const pending = members.filter(m => !m.notified_at)
  if (!pending.length) return { error: '', success: 'All registered buyers have already been notified.' }

  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)
  const link = buildStandaloneUrl('buytogether', '/g/' + groupId)
  let sent = 0
  for (const member of pending) {
    try {
      const { error: emailError } = await resend.emails.send({
        from: 'OurDahanu <hello@ourdahanu.in>',
        to: member.email,
        subject: 'Your Buy Together group has reached its target!',
        text: `Hello ${member.name},\n\nYour Buy Together group "${group.title}" has reached ${group.target_count} interested buyers. OurDahanu will coordinate next steps with you. No price or discount has been guaranteed and joining does not oblige you to buy.\n\nView group: ${link}\n\nYour contact details are not shared with other buyers.\nOurDahanu`,
      })
      if (emailError) {
        console.error('[buy-together] email provider rejected delivery', emailError.name)
        continue
      }
      const { error: updateError } = await db.from('buy_together_members')
        .update({ notified_at: new Date().toISOString() })
        .eq('group_id', groupId).eq('user_id', member.user_id).is('notified_at', null)
      if (updateError) {
        console.error('[buy-together] could not record email delivery', updateError.code)
        continue
      }
      sent++
    } catch (error) {
      console.error('[buy-together] email sending failed', error instanceof Error ? error.name : 'unknown')
    }
  }
  revalidatePath('/admin/buy-together')
  return { error: '', success: `Sent ${sent} of ${pending.length} pending emails. You can retry unsent recipients.` }
}
