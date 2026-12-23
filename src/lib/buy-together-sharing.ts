import type { GroupStatus, PublicBuyGroup } from './buy-together'
import { siteConfig } from './site-config'

export type ShareableGroup = Pick<PublicBuyGroup, 'id' | 'title' | 'category' | 'area' | 'target_count' | 'memberCount' | 'status'>

export function getShareableGroup(group: ShareableGroup | null): ShareableGroup | null {
  if (!group || (group.status !== 'open' && group.status !== 'negotiating')) return null
  const { id, title, category, area, target_count, memberCount, status } = group
  // Deliberately reconstruct rather than spread: no member, creator or
  // private contact fields can accidentally end up in a preview or share.
  return { id, title, category, area, target_count, memberCount, status }
}

export function groupProgress(memberCount: number, target: number) {
  const remaining = Math.max(0, target - memberCount)
  return {
    remaining,
    percent: target > 0 ? Math.min(100, Math.max(0, Math.round(memberCount / target * 100))) : 0,
    label: remaining === 0 ? 'Target reached' : `${remaining} more ${remaining === 1 ? 'buyer' : 'buyers'} to reach the target`,
  }
}

export function groupPhase(status: GroupStatus, memberCount: number, target: number) {
  if (status === 'pending') return { label: 'Awaiting admin review', description: 'Only the creator and admins can view this request until approval. You cannot invite other buyers yet.' }
  if (status === 'closed') return { label: 'Closed', description: 'This group is closed to new buyers and dealer submissions.' }
  if (status === 'negotiating') return { label: 'Negotiating', description: 'The admin is coordinating dealer quotations. New buyers cannot join during this phase.' }
  if (memberCount >= target) return { label: 'Target reached', description: 'The group has reached its target. The admin can approach dealers; no discount is guaranteed.' }
  return { label: 'Collecting interest', description: 'Join or invite interested neighbours to help build bargaining power. No purchase or discount is guaranteed.' }
}

const BUY_TOGETHER_ORIGIN = `https://buytogether.${siteConfig.domain}`
export const BUY_TOGETHER_SOCIAL_IMAGE = `${BUY_TOGETHER_ORIGIN}/api/buy-together/social-image/v1`

export function groupShareUrls(id: string) {
  return {
    url: `${BUY_TOGETHER_ORIGIN}/g/${encodeURIComponent(id)}`,
    image: `${BUY_TOGETHER_SOCIAL_IMAGE}/${encodeURIComponent(id)}`,
  }
}

export function groupShareText(group: ShareableGroup) {
  const phase = groupPhase(group.status, group.memberCount, group.target_count)
  const progress = `${group.memberCount}/${group.target_count} interested buyers.`
  return `${group.title} · ${group.area}\n${progress} ${phase.label}.\n${group.status === 'open' ? 'Interested? Join free.' : 'Follow the group for updates.'} No obligation to buy; discounts are not guaranteed.`
}

export function groupShareDescription(group: ShareableGroup) {
  return `${group.title} in ${group.area} — ${group.memberCount} of ${group.target_count} interested buyers. ${groupPhase(group.status, group.memberCount, group.target_count).label}. Participation is free and non-binding.`
}

/** No bundled contact consent or historical membership counts as opt-in. */
export function eligibleMilestoneRecipients<T extends {
  milestone_email_opt_in?: boolean | null
  notified_at: string | null
  notification_claimed_at: string | null
}>(members: T[], staleBefore: string) {
  return members.filter(member =>
    member.milestone_email_opt_in === true &&
    !member.notified_at &&
    (!member.notification_claimed_at || member.notification_claimed_at < staleBefore)
  )
}
